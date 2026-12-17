import { onMounted, type Ref } from 'vue'

export function useDialogLightDismiss(dialogRef: Ref<HTMLDialogElement | null>) {
  onMounted(() => {
    const dialog = dialogRef.value
    if (!dialog) return

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect()
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        )
      }
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e)
      })
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e)) {
          dialog.close()
        }
      })
    }
  })

  function openDialog() {
    const dialog = dialogRef.value
    if (dialog && !dialog.open) {
      dialog.showModal()
    }
  }

  function closeDialog() {
    const dialog = dialogRef.value
    if (dialog && dialog.open) {
      dialog.close()
    }
  }

  return { openDialog, closeDialog }
}
