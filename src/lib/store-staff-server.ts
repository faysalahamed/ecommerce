import { db } from '@/lib/db'

/**
 * Returns the store owner's user ID for a retailer or store employee.
 * If the user is a store employee (storeOwnerId is set), returns storeOwnerId;
 * otherwise returns the user's own ID.
 */
export async function getEffectiveRetailerId(userId: string): Promise<string> {
  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { storeOwnerId: true },
    })
    return user?.storeOwnerId || userId
  } catch {
    // Fallback to raw query in case Next.js dev server holds a stale PrismaClient singleton after schema push
    try {
      const rows = await db.$queryRawUnsafe<{ storeOwnerId: string | null }[]>(
        `SELECT "storeOwnerId" FROM "User" WHERE id = $1 LIMIT 1`,
        userId
      )
      return rows?.[0]?.storeOwnerId || userId
    } catch {
      return userId
    }
  }
}
