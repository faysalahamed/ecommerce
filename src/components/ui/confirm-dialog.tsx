'use client'

import React from 'react'
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning' | 'default'
  loading?: boolean
  onConfirm: () => void | Promise<void>
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const isDanger = variant === 'danger'
  const isWarning = variant === 'warning'

  return (
    <Dialog open={open} onOpenChange={(next) => !loading && onOpenChange(next)}>
      <DialogContent className="max-w-md p-6 rounded-2xl border border-gray-200 bg-white shadow-xl">
        <div className="flex items-start gap-4">
          <div
            className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${
              isDanger
                ? 'bg-red-50 text-red-600 ring-4 ring-red-50/70'
                : isWarning
                  ? 'bg-amber-50 text-amber-600 ring-4 ring-amber-50/70'
                  : 'bg-sky-50 text-sky-600 ring-4 ring-sky-50/70'
            }`}
          >
            {isDanger ? (
              <Trash2 className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>
          <DialogHeader className="text-left space-y-1.5 flex-1">
            <DialogTitle className="text-base font-bold text-gray-900 leading-snug">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <DialogFooter className="mt-5 flex flex-row justify-end gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
            className="h-9 px-4 text-xs font-semibold border-gray-200 text-gray-700 hover:bg-gray-50"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-9 px-4 text-xs font-bold text-white shadow-xs ${
              isDanger
                ? 'bg-red-600 hover:bg-red-700'
                : isWarning
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-sky-600 hover:bg-sky-700'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                Processing...
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
