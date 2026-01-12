export function generateDeliveryNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 1000)).padStart(3, '0');
  return `DL-${year}${month}${day}-${random}`;
}

export function calculateDeliveryProgress(
  items: Array<{ quantity: number; delivered_quantity: number }>
): { delivered: number; total: number; percentage: number } {
  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  const delivered = items.reduce((sum, item) => sum + item.delivered_quantity, 0);
  const percentage = total > 0 ? Math.round((delivered / total) * 100) : 0;

  return { delivered, total, percentage };
}

export function getRemainingItems(
  items: Array<{ name: string; quantity: number; delivered_quantity: number; unit: string }>
): Array<{ name: string; remaining: number; unit: string }> {
  return items
    .map(item => ({
      name: item.name,
      remaining: item.quantity - item.delivered_quantity,
      unit: item.unit,
    }))
    .filter(item => item.remaining > 0);
}
