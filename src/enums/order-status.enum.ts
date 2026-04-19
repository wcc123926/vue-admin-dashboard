/**
 * Order Status Enum
 * Represents the lifecycle states of an order in the system
 * 
 * @example
 * const status = OrderStatus.Pending // 'PENDING'
 */
export enum OrderStatus {
  Pending = 'PENDING',
  Approved = 'APPROVED',
  Shipped = 'SHIPPED',
  Delivered = 'DELIVERED',
  Cancelled = 'CANCELLED'
}

/**
 * UI mapping for order statuses
 * Provides label and color information for rendering status badges
 */
export const OrderStatusMap: Record<OrderStatus, { label: string; color: string }> = {
  [OrderStatus.Pending]: { label: 'Pending', color: 'warning' },
  [OrderStatus.Approved]: { label: 'Approved', color: 'primary' },
  [OrderStatus.Shipped]: { label: 'Shipped', color: 'info' },
  [OrderStatus.Delivered]: { label: 'Delivered', color: 'success' },
  [OrderStatus.Cancelled]: { label: 'Cancelled', color: 'danger' }
}

/**
 * Get status label for display
 */
export function getStatusLabel(status: OrderStatus): string {
  return OrderStatusMap[status]?.label || status
}

/**
 * Get status color for UI components
 */
export function getStatusColor(status: OrderStatus): string {
  return OrderStatusMap[status]?.color || 'secondary'
}

/**
 * Valid status transitions map
 * Defines which status can transition to which other statuses
 */
export const StatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.Pending]: [OrderStatus.Approved, OrderStatus.Cancelled],
  [OrderStatus.Approved]: [OrderStatus.Shipped, OrderStatus.Cancelled],
  [OrderStatus.Shipped]: [OrderStatus.Delivered, OrderStatus.Cancelled],
  [OrderStatus.Delivered]: [],
  [OrderStatus.Cancelled]: []
}

/**
 * Get available next statuses for a given status
 */
export function getNextStatusOptions(currentStatus: OrderStatus): OrderStatus[] {
  return StatusTransitions[currentStatus] || []
}

/**
 * Check if a status transition is valid
 */
export function isValidTransition(from: OrderStatus, to: OrderStatus): boolean {
  return StatusTransitions[from]?.includes(to) || false
}

/**
 * Get all statuses as select options
 */
export function getStatusSelectOptions(): { value: OrderStatus; label: string }[] {
  return Object.values(OrderStatus).map(status => ({
    value: status,
    label: OrderStatusMap[status].label
  }))
}

/**
 * Status groups for quick filtering
 */
export enum StatusGroup {
  All = 'ALL',
  Pending = 'PENDING_GROUP',
  InProgress = 'IN_PROGRESS_GROUP',
  Completed = 'COMPLETED_GROUP',
  Cancelled = 'CANCELLED_GROUP'
}

/**
 * Map status groups to their corresponding statuses
 */
export const StatusGroupMap: Record<StatusGroup, { label: string; statuses: OrderStatus[] }> = {
  [StatusGroup.All]: { label: '全部', statuses: [] },
  [StatusGroup.Pending]: { label: '待处理', statuses: [OrderStatus.Pending] },
  [StatusGroup.InProgress]: { label: '进行中', statuses: [OrderStatus.Approved, OrderStatus.Shipped] },
  [StatusGroup.Completed]: { label: '已完成', statuses: [OrderStatus.Delivered] },
  [StatusGroup.Cancelled]: { label: '已取消', statuses: [OrderStatus.Cancelled] }
}

/**
 * Get status group for a given status
 */
export function getStatusGroup(status: OrderStatus): StatusGroup {
  for (const [group, { statuses }] of Object.entries(StatusGroupMap)) {
    if (statuses.includes(status)) {
      return group as StatusGroup
    }
  }
  return StatusGroup.All
}
