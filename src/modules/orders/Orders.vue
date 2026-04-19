<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOrderStore } from '@/stores'
import { PageHeader, BaseTable, StatusBadge, BaseButton, BaseInput, BaseSelect } from '@/components/common'
import OrderDetailDialog from './OrderDetailDialog.vue'
import { 
  OrderStatus, 
  OrderStatusMap, 
  getStatusSelectOptions,
  OrderStatusGroup,
  OrderStatusGroupMap,
  StatusGroupMappings
} from '@/enums/order-status.enum'
import type { Order, OrderItem, TableColumn, SelectOption } from '@/types'

const { t } = useI18n()
const orderStore = useOrderStore()

// Local state
const showDetailDialog = ref(false)
const selectedOrder = ref<Order | null>(null)
const searchQuery = ref('')
const statusFilter = ref<OrderStatus | null>(null)
const statusGroupFilter = ref<OrderStatusGroup>(OrderStatusGroup.All)

// Table columns with sortable configuration - reordered for better workflow
const columns = computed<TableColumn<Order>[]>(() => [
  { key: 'status', label: t('orders.status'), width: '130px', sortable: true },
  { key: 'orderNumber', label: t('orders.orderNumber'), width: '140px', sortable: true },
  { key: 'customerName', label: t('orders.customer'), sortable: true },
  { key: 'items', label: t('orders.items'), sortable: false, formatter: (val) => `${(val as OrderItem[]).length} items` },
  { key: 'total', label: t('orders.total'), align: 'right', sortable: true, formatter: (val) => `$${Number(val).toFixed(2)}` },
  { key: 'createdAt', label: t('common.date'), width: '140px', sortable: true, formatter: (val) => new Date(String(val)).toLocaleDateString() }
])

// Status filter options
const statusOptions = computed<SelectOption[]>(() => [
  { value: '', label: t('orders.allStatuses') },
  ...getStatusSelectOptions()
])

// Breadcrumbs
const breadcrumbs = computed(() => [
  { label: t('menu.dashboard'), route: '/dashboard' },
  { label: t('menu.orders') }
])

// Current sort state for table
const currentSort = computed(() => ({
  field: orderStore.sorting.field as string | null,
  direction: orderStore.sorting.direction
}))

// Status groups for filter tabs
const statusGroups = computed(() => [
  { group: OrderStatusGroup.All, ...OrderStatusGroupMap[OrderStatusGroup.All] },
  { group: OrderStatusGroup.Pending, ...OrderStatusGroupMap[OrderStatusGroup.Pending] },
  { group: OrderStatusGroup.InProgress, ...OrderStatusGroupMap[OrderStatusGroup.InProgress] },
  { group: OrderStatusGroup.Completed, ...OrderStatusGroupMap[OrderStatusGroup.Completed] }
])

// Count of orders in each status group (calculated from global status counts, not filtered)
const statusGroupCounts = computed(() => {
  const counts: Record<OrderStatusGroup, number> = {
    [OrderStatusGroup.All]: 0,
    [OrderStatusGroup.Pending]: 0,
    [OrderStatusGroup.InProgress]: 0,
    [OrderStatusGroup.Completed]: 0
  }
  
  // Use global status counts from store (not filtered)
  const globalCounts = orderStore.statusCounts
  if (globalCounts) {
    counts[OrderStatusGroup.Pending] = globalCounts[OrderStatus.Pending]
    counts[OrderStatusGroup.InProgress] = globalCounts[OrderStatus.Approved] + globalCounts[OrderStatus.Shipped]
    counts[OrderStatusGroup.Completed] = globalCounts[OrderStatus.Delivered] + globalCounts[OrderStatus.Cancelled]
    counts[OrderStatusGroup.All] = 
      counts[OrderStatusGroup.Pending] + 
      counts[OrderStatusGroup.InProgress] + 
      counts[OrderStatusGroup.Completed]
  } else {
    // Fallback to pagination total
    counts[OrderStatusGroup.All] = orderStore.pagination.total
  }
  
  return counts
})

/**
 * Map status to badge variant
 */
function getStatusVariant(status: OrderStatus): 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' {
  const color = OrderStatusMap[status]?.color || 'secondary'
  const colorMap: Record<string, 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'> = {
    primary: 'primary',
    secondary: 'secondary',
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info'
  }
  return colorMap[color] || 'secondary'
}

/**
 * Get status label
 */
function getStatusLabel(status: OrderStatus): string {
  return OrderStatusMap[status]?.label || status
}

/**
 * Get row class based on order status for visual distinction
 */
function getRowClass(order: Order): Record<string, boolean> {
  const status = order.status
  return {
    'row-status-pending': status === OrderStatus.Pending,
    'row-status-approved': status === OrderStatus.Approved,
    'row-status-shipped': status === OrderStatus.Shipped,
    'row-status-delivered': status === OrderStatus.Delivered,
    'row-status-cancelled': status === OrderStatus.Cancelled
  }
}

/**
 * Handle row click to show order details
 */
function handleRowClick(order: Order): void {
  selectedOrder.value = order
  showDetailDialog.value = true
}

/**
 * Handle pagination
 */
function handlePageChange(page: number): void {
  orderStore.setPage(page)
  orderStore.fetchOrders(page)
}

/**
 * Handle column sorting
 */
function handleSort(field: string, direction: 'asc' | 'desc'): void {
  orderStore.setSorting(field as keyof Order, direction)
  orderStore.fetchOrders(1)
}

/**
 * Handle search
 */
function handleSearch(): void {
  orderStore.setFilters({ search: searchQuery.value })
  orderStore.fetchOrders(1)
}

/**
 * Handle status filter change
 */
function handleStatusChange(status: string | number | null): void {
  statusFilter.value = (status || null) as OrderStatus | null
  orderStore.setFilters({ status: statusFilter.value })
  orderStore.fetchOrders(1)
}

/**
 * Handle status group filter change
 */
function handleStatusGroupChange(group: OrderStatusGroup): void {
  statusGroupFilter.value = group
  // If selecting a specific group, set the status filter to match that group
  if (group === OrderStatusGroup.All) {
    statusFilter.value = null
    orderStore.setFilters({ status: null })
  } else {
    // Set the filter to all statuses in the group (supports multiple statuses)
    const statuses = StatusGroupMappings[group]
    if (statuses.length > 0) {
      // For group filters, use array of statuses
      if (statuses.length > 1) {
        statusFilter.value = statuses[0] // UI shows first status as indicator
        orderStore.setFilters({ status: statuses }) // Filter uses all statuses in group
      } else {
        statusFilter.value = statuses[0]
        orderStore.setFilters({ status: statusFilter.value })
      }
    }
  }
  orderStore.fetchOrders(1)
}

/**
 * Clear all filters
 */
function clearFilters(): void {
  searchQuery.value = ''
  statusFilter.value = null
  statusGroupFilter.value = OrderStatusGroup.All
  orderStore.clearFilters()
  orderStore.fetchOrders(1)
}

/**
 * Handle dialog close
 */
function handleDialogClose(): void {
  selectedOrder.value = null
}

// Watch for currentOrder changes from store
watch(() => orderStore.currentOrder, (order) => {
  if (order) {
    selectedOrder.value = order
  }
})

// Fetch orders on mount
onMounted(() => {
  orderStore.fetchStatusCounts()
  orderStore.fetchOrders()
})
</script>

<template>
  <div class="orders-page">
    <!-- Page Header -->
    <PageHeader
      :title="t('orders.title')"
      :subtitle="t('orders.subtitle')"
      :breadcrumbs="breadcrumbs"
    >
      <template #actions>
        <BaseButton variant="outline" size="sm" @click="orderStore.fetchOrders()">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="margin-right: 0.5rem">
            <path d="M14 8A6 6 0 1 1 8 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M8 2V5L10 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          {{ t('common.refresh') || 'Refresh' }}
        </BaseButton>
        <BaseButton variant="primary">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="margin-right: 0.5rem">
            <path d="M8 3V13M3 8H13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
          {{ t('orders.newOrder') }}
        </BaseButton>
      </template>
    </PageHeader>

    <!-- Status Group Tabs -->
    <div class="status-tabs">
      <button
        v-for="group in statusGroups"
        :key="group.group"
        class="status-tab"
        :class="{ 
          'status-tab-active': statusGroupFilter === group.group,
          [`status-tab-${group.color}`]: true 
        }"
        @click="handleStatusGroupChange(group.group)"
      >
        <span class="tab-label">{{ group.label }}</span>
        <span class="tab-count" :class="{ 'tab-count-active': statusGroupFilter === group.group }">
          {{ statusGroupCounts[group.group] }}
        </span>
      </button>
    </div>

    <!-- Filters Bar -->
    <div class="filters-bar">
      <div class="filter-group">
        <BaseInput
          v-model="searchQuery"
          type="search"
          :placeholder="t('orders.searchPlaceholder')"
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" class="search-icon">
              <circle cx="8" cy="8" r="5" stroke="currentColor" stroke-width="1.5"/>
              <path d="M15 15L12 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </template>
        </BaseInput>
        
        <BaseSelect
          :model-value="statusFilter"
          :options="statusOptions"
          :placeholder="t('orders.filterByStatus')"
          @update:model-value="handleStatusChange"
        />
        
        <BaseButton 
          v-if="orderStore.hasFilters" 
          variant="ghost" 
          size="sm"
          @click="clearFilters"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style="margin-right: 0.375rem">
            <path d="M10.5 3.5L3.5 10.5M3.5 3.5L10.5 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          {{ t('common.clearFilters') }}
        </BaseButton>
      </div>
      
      <div class="filter-info">
        <span class="count">{{ orderStore.pagination.total }}</span> 
        {{ t('orders.orders') }}
        <span v-if="orderStore.hasFilters" class="filtered-text">
          ({{ t('common.showing') }} {{ orderStore.orders.length }} {{ t('common.filtered') || 'filtered' }})
        </span>
      </div>
    </div>

    <!-- Orders Table -->
    <div class="table-container">
      <BaseTable
        :columns="columns"
        :data="orderStore.orders"
        :pagination="{
          page: orderStore.pagination.page,
          pageSize: orderStore.pagination.pageSize,
          total: orderStore.pagination.total
        }"
        :loading="orderStore.isLoading"
        :sortable="true"
        :current-sort="currentSort"
        :row-class="getRowClass"
        @row-click="handleRowClick"
        @page-change="handlePageChange"
        @sort="handleSort"
      >
        <template #cell-status="{ row }">
          <StatusBadge
            :status="getStatusLabel((row as Order).status)"
            :variant="getStatusVariant((row as Order).status)"
            dot
          />
        </template>
      </BaseTable>
    </div>

    <!-- Error Message -->
    <div v-if="orderStore.error" class="error-message">
      <span>{{ orderStore.error }}</span>
      <button @click="orderStore.clearError">Dismiss</button>
    </div>

    <!-- Order Detail Dialog -->
    <OrderDetailDialog
      v-model="showDetailDialog"
      :order="selectedOrder"
      @close="handleDialogClose"
    />
  </div>
</template>

<style scoped>
.orders-page {
  max-width: 1400px;
}

/* Status Tabs */
.status-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.status-tab {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 0.875rem;
  font-weight: 500;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.15s ease;
}

.status-tab:hover {
  border-color: #d1d5db;
  background: #f9fafb;
}

.status-tab-active {
  border-color: #3b82f6;
  background: #eff6ff;
  color: #2563eb;
  box-shadow: 0 1px 2px rgba(59, 130, 246, 0.1);
}

.tab-label {
  display: inline-block;
}

.tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 0.375rem;
  background: #f3f4f6;
  border-radius: 10px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
}

.tab-count-active {
  background: #dbeafe;
  color: #1d4ed8;
}

/* Color variants for tabs */
.status-tab-warning.status-tab-active {
  border-color: #d97706;
  background: #fffbeb;
  color: #92400e;
}

.status-tab-warning.status-tab-active .tab-count-active {
  background: #fde68a;
  color: #92400e;
}

.status-tab-info.status-tab-active {
  border-color: #0284c7;
  background: #f0f9ff;
  color: #075985;
}

.status-tab-info.status-tab-active .tab-count-active {
  background: #bae6fd;
  color: #075985;
}

.status-tab-success.status-tab-active {
  border-color: #059669;
  background: #ecfdf5;
  color: #065f46;
}

.status-tab-success.status-tab-active .tab-count-active {
  background: #a7f3d0;
  color: #065f46;
}

.filters-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.filter-group :deep(.base-input),
.filter-group :deep(.base-select) {
  min-width: 200px;
}

.search-icon {
  margin-left: 0.75rem;
  color: #9ca3af;
}

.filter-info {
  font-size: 0.875rem;
  color: var(--text-secondary, #6b7280);
}

.filter-info .count {
  font-weight: 600;
  color: var(--text-primary, #1f2937);
}

.filter-info .filtered-text {
  color: var(--text-muted, #9ca3af);
}

.table-container {
  background: white;
  border-radius: 12px;
  overflow: hidden;
}

/* Row status styling for visual distinction */
.table-container :deep(.row-status-pending) {
  border-left: 3px solid #d97706;
}

.table-container :deep(.row-status-pending:hover),
.table-container :deep(.striped .row-status-pending:nth-child(even)) {
  background-color: #fffbeb !important;
}

.table-container :deep(.row-status-approved) {
  border-left: 3px solid #2563eb;
}

.table-container :deep(.row-status-approved:hover),
.table-container :deep(.striped .row-status-approved:nth-child(even)) {
  background-color: #eff6ff !important;
}

.table-container :deep(.row-status-shipped) {
  border-left: 3px solid #0284c7;
}

.table-container :deep(.row-status-shipped:hover),
.table-container :deep(.striped .row-status-shipped:nth-child(even)) {
  background-color: #f0f9ff !important;
}

.table-container :deep(.row-status-delivered) {
  border-left: 3px solid #059669;
}

.table-container :deep(.row-status-delivered:hover),
.table-container :deep(.striped .row-status-delivered:nth-child(even)) {
  background-color: #ecfdf5 !important;
}

.table-container :deep(.row-status-cancelled) {
  border-left: 3px solid #dc2626;
  opacity: 0.7;
}

.table-container :deep(.row-status-cancelled:hover),
.table-container :deep(.striped .row-status-cancelled:nth-child(even)) {
  background-color: #fef2f2 !important;
  opacity: 0.85;
}

.error-message {
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #dc2626;
  font-size: 0.875rem;
}

.error-message button {
  background: none;
  border: none;
  color: #dc2626;
  font-weight: 500;
  cursor: pointer;
  text-decoration: underline;
}

@media (max-width: 768px) {
  .filters-bar {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-group {
    width: 100%;
  }
  
  .filter-group :deep(.base-input),
  .filter-group :deep(.base-select) {
    min-width: 100%;
    flex: 1;
  }
  
  .filter-info {
    text-align: center;
  }
}
</style>
