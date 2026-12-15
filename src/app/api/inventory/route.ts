import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getSession } from '@/lib/auth'
import { checkServerRight } from '@/lib/rbac'
import { getEffectiveRetailerId } from '@/lib/store-staff-server'

async function requireInventoryAccess(session: { userId: string; role: string } | null) {
  if (!session) return false
  if (session.role === 'ADMIN') return true
  const check = await checkServerRight(session.userId, 'inventory.manage')
  return check.allowed
}

async function syncProductTotalStock(tx: any, productId: string) {
  const agg = await tx.productInventory.aggregate({
    where: { productId },
    _sum: { quantity: true },
  })
  const totalStock = Math.max(0, Number(agg._sum?.quantity || 0))
  await tx.product.update({
    where: { id: productId },
    data: { stock: totalStock },
  })
  return totalStock
}

// GET /api/inventory — Fetch warehouses, per-warehouse product stock, and movement logs
export async function GET() {
  try {
    const session = await getSession()
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const allowed =
      (await requireInventoryAccess(session)) ||
      ['ORDER_MANAGER', 'RETAILER'].includes(session.role)
    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden: Inventory access required' }, { status: 403 })
    }

    const productWhere: Record<string, unknown> = {}
    if (session.role === 'RETAILER') {
      productWhere.retailerId = await getEffectiveRetailerId(session.userId)
    }

    const [warehousesRaw, products, logs] = await Promise.all([
      db.warehouse.findMany({
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
        include: {
          inventories: {
            select: { quantity: true, productId: true },
          },
        },
      }),
      db.product.findMany({
        where: productWhere,
        select: {
          id: true,
          name: true,
          sku: true,
          stock: true,
          price: true,
          status: true,
          images: true,
          category: { select: { name: true } },
          inventories: {
            include: {
              warehouse: {
                select: { id: true, name: true, code: true, type: true, isActive: true },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 300,
      }),
      db.inventoryLog.findMany({
        include: {
          product: { select: { id: true, name: true, sku: true } },
          warehouse: { select: { id: true, name: true, code: true, type: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ])

    const warehouses = warehousesRaw.map((w) => ({
      id: w.id,
      name: w.name,
      code: w.code,
      type: w.type,
      location: w.location,
      address: w.address,
      phone: w.phone,
      isDefault: w.isDefault,
      isActive: w.isActive,
      createdAt: w.createdAt,
      totalUnits: w.inventories.reduce((s, inv) => s + (inv.quantity || 0), 0),
      skuCount: w.inventories.filter((inv) => inv.quantity > 0).length,
    }))

    return NextResponse.json({
      ok: true,
      warehouses,
      products,
      logs,
    })
  } catch (error) {
    console.error('GET /api/inventory error:', error)
    return NextResponse.json({ error: 'Failed to load inventory' }, { status: 500 })
  }
}

// POST /api/inventory — Manage warehouses, adjust stock, or transfer between warehouses/hubs
export async function POST(req: NextRequest) {
  try {
    const session = await getSession()
    const allowed = await requireInventoryAccess(session)
    if (!allowed || !session) {
      return NextResponse.json({ error: 'Unauthorized: Inventory management permission required' }, { status: 403 })
    }

    const body = await req.json().catch(() => ({}))
    const { action } = body

    if (action === 'create_warehouse') {
      const { name, code, type = 'WAREHOUSE', location, address, phone, isDefault = false } = body
      if (!name || !code) {
        return NextResponse.json({ error: 'Warehouse/Hub name and code are required' }, { status: 400 })
      }
      const cleanCode = String(code)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]+/g, '-')

      const existing = await db.warehouse.findUnique({ where: { code: cleanCode } })
      if (existing) {
        return NextResponse.json({ error: `Code "${cleanCode}" already exists` }, { status: 409 })
      }

      const created = await db.$transaction(async (tx) => {
        if (isDefault) {
          await tx.warehouse.updateMany({ data: { isDefault: false } })
        }
        return tx.warehouse.create({
          data: {
            name: String(name).trim(),
            code: cleanCode,
            type: ['WAREHOUSE', 'HUB', 'BRANCH'].includes(type) ? type : 'WAREHOUSE',
            location: location?.trim() || null,
            address: address?.trim() || null,
            phone: phone?.trim() || null,
            isDefault: Boolean(isDefault),
            isActive: true,
          },
        })
      })

      return NextResponse.json({ ok: true, warehouse: created }, { status: 201 })
    }

    if (action === 'update_warehouse') {
      const { id, name, type, location, address, phone, isActive, isDefault } = body
      if (!id) return NextResponse.json({ error: 'Warehouse ID is required' }, { status: 400 })

      const updated = await db.$transaction(async (tx) => {
        if (isDefault === true) {
          await tx.warehouse.updateMany({ data: { isDefault: false } })
        }
        return tx.warehouse.update({
          where: { id },
          data: {
            ...(name !== undefined ? { name: String(name).trim() } : {}),
            ...(type !== undefined ? { type } : {}),
            ...(location !== undefined ? { location: location?.trim() || null } : {}),
            ...(address !== undefined ? { address: address?.trim() || null } : {}),
            ...(phone !== undefined ? { phone: phone?.trim() || null } : {}),
            ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
            ...(isDefault !== undefined ? { isDefault: Boolean(isDefault) } : {}),
          },
        })
      })

      return NextResponse.json({ ok: true, warehouse: updated })
    }

    if (action === 'adjust_stock') {
      const { productId, warehouseId, mode = 'IN', quantity, reorderLevel, reference } = body
      const qtyNum = Math.floor(Number(quantity))
      if (!productId || !warehouseId || isNaN(qtyNum) || qtyNum < 0) {
        return NextResponse.json({ error: 'Valid product, warehouse, and quantity are required' }, { status: 400 })
      }

      const result = await db.$transaction(async (tx) => {
        const existingInv = await tx.productInventory.findUnique({
          where: { productId_warehouseId: { productId, warehouseId } },
        })
        const currentQty = existingInv?.quantity || 0
        let newQty = currentQty
        let change = 0
        let logType = 'ADJUSTMENT'

        if (mode === 'IN') {
          newQty = currentQty + qtyNum
          change = qtyNum
          logType = 'STOCK_IN'
        } else if (mode === 'OUT') {
          if (currentQty < qtyNum) {
            throw new Error(`Insufficient stock in this location (Available: ${currentQty})`)
          }
          newQty = currentQty - qtyNum
          change = -qtyNum
          logType = 'STOCK_OUT'
        } else {
          newQty = qtyNum
          change = qtyNum - currentQty
          logType = 'ADJUSTMENT'
        }

        const inv = await tx.productInventory.upsert({
          where: { productId_warehouseId: { productId, warehouseId } },
          update: {
            quantity: newQty,
            ...(reorderLevel !== undefined ? { reorderLevel: Math.max(0, Number(reorderLevel) || 5) } : {}),
          },
          create: {
            productId,
            warehouseId,
            quantity: newQty,
            reorderLevel: reorderLevel !== undefined ? Math.max(0, Number(reorderLevel) || 5) : 5,
          },
        })

        await tx.inventoryLog.create({
          data: {
            productId,
            warehouseId,
            type: logType,
            quantityChange: change,
            balanceAfter: newQty,
            reference: reference?.trim() || `Manual ${logType}`,
            performedBy: session.name,
          },
        })

        const totalStock = await syncProductTotalStock(tx, productId)
        return { inv, totalStock }
      })

      return NextResponse.json({ ok: true, ...result })
    }

    if (action === 'transfer_stock') {
      const { productId, fromWarehouseId, toWarehouseId, quantity, reference } = body
      const qtyNum = Math.floor(Number(quantity))
      if (!productId || !fromWarehouseId || !toWarehouseId || fromWarehouseId === toWarehouseId || isNaN(qtyNum) || qtyNum <= 0) {
        return NextResponse.json(
          { error: 'Valid product, distinct source & destination warehouses, and positive quantity are required' },
          { status: 400 }
        )
      }

      const result = await db.$transaction(async (tx) => {
        const sourceInv = await tx.productInventory.findUnique({
          where: { productId_warehouseId: { productId, warehouseId: fromWarehouseId } },
        })
        const sourceQty = sourceInv?.quantity || 0
        if (sourceQty < qtyNum) {
          throw new Error(`Insufficient stock in source warehouse (Available: ${sourceQty})`)
        }

        const destInv = await tx.productInventory.findUnique({
          where: { productId_warehouseId: { productId, warehouseId: toWarehouseId } },
        })
        const destQty = destInv?.quantity || 0

        const newSourceQty = sourceQty - qtyNum
        const newDestQty = destQty + qtyNum

        await tx.productInventory.update({
          where: { productId_warehouseId: { productId, warehouseId: fromWarehouseId } },
          data: { quantity: newSourceQty },
        })

        await tx.productInventory.upsert({
          where: { productId_warehouseId: { productId, warehouseId: toWarehouseId } },
          update: { quantity: newDestQty },
          create: { productId, warehouseId: toWarehouseId, quantity: newDestQty, reorderLevel: 5 },
        })

        await tx.inventoryLog.create({
          data: {
            productId,
            warehouseId: fromWarehouseId,
            targetWarehouseId: toWarehouseId,
            type: 'TRANSFER',
            quantityChange: -qtyNum,
            balanceAfter: newSourceQty,
            reference: reference?.trim() || 'Inter-warehouse transfer (Out)',
            performedBy: session.name,
          },
        })

        await tx.inventoryLog.create({
          data: {
            productId,
            warehouseId: toWarehouseId,
            targetWarehouseId: fromWarehouseId,
            type: 'TRANSFER',
            quantityChange: qtyNum,
            balanceAfter: newDestQty,
            reference: reference?.trim() || 'Inter-warehouse transfer (In)',
            performedBy: session.name,
          },
        })

        const totalStock = await syncProductTotalStock(tx, productId)
        return { newSourceQty, newDestQty, totalStock }
      })

      return NextResponse.json({ ok: true, ...result })
    }

    return NextResponse.json({ error: 'Invalid inventory action' }, { status: 400 })
  } catch (error: unknown) {
    console.error('POST /api/inventory error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Inventory operation failed' },
      { status: 400 }
    )
  }
}
