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
 * Order Status Groups
 * Used for grouping statuses in UI filters
 */
export enum OrderStatusGroup {
  All = 'ALL',
  Pending = 'PENDING_GROUP',
  InProgress = 'IN_PROGRESS',
  Completed = 'COMPLETED'
}

/**
 * Status group mappings
 * Defines which statuses belong to which groups
 */
export const StatusGroupMappings: Record<OrderStatusGroup, OrderStatus[]> = {
  [OrderStatusGroup.All]: [],
  [OrderStatusGroup.Pending]: [OrderStatus.Pending],
  [OrderStatusGroup.InProgress]: [OrderStatus.Approved, OrderStatus.Shipped],
  [OrderStatusGroup.Completed]: [OrderStatus.Delivered, OrderStatus.Cancelled]
}

/**
 * UI mapping for order statuses
 * Provides label and color information for rendering status badges
 */
export const OrderStatusMap: Record<OrderStatus, { label: string; color: string; group: OrderStatusGroup }> = {
  [OrderStatus.Pending]: { label: 'Pending', color: 'warning', group: OrderStatusGroup.Pending },
  [OrderStatus.Approved]: { label: 'Approved', color: 'primary', group: OrderStatusGroup.InProgress },
  [OrderStatus.Shipped]: { label: 'Shipped', color: 'info', group: OrderStatusGroup.InProgress },
  [OrderStatus.Delivered]: { label: 'Delivered', color: 'success', group: OrderStatusGroup.Completed },
  [OrderStatus.Cancelled]: { label: 'Cancelled', color: 'danger', group: OrderStatusGroup.Completed }
}

/**
 * UI mapping for status groups
 */
export const OrderStatusGroupMap: Record<OrderStatusGroup, { label: string; color: string }> = {
  [OrderStatusGroup.All]: { label: 'All Orders', color: 'secondary' },
  [OrderStatusGroup.Pending]: { label: 'To Do', color: 'warning' },
  [OrderStatusGroup.InProgress]: { label: 'In Progress', color: 'info' },
  [OrderStatusGroup.Completed]: { label: 'Completed', color: 'success' }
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
