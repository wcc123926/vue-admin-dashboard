<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useOrderStore } from '@/stores'
import { BaseModal, StatusBadge, BaseButton, BaseSelect } from '@/components/common'
import { 
  OrderStatus, 
  OrderStatusMap,
  getNextStatusOptions 
} from '@/enums/order-status.enum'
import type { Order, SelectOption } from '@/types'

interface Props {
  modelValue: boolean
  order: Order | null
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
}>()

const { t } = useI18n()
const orderStore = useOrderStore()

// Computed for v-model binding
const isOpen = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// Available status transitions for current order
const availableStatusOptions = computed<SelectOption[]>(() => {
  if (!props.order) return []
  
  const currentStatus = props.order.status
  const transitions = getNextStatusOptions(currentStatus)
  
  // Include current status and available transitions
  return [
    { value: currentStatus, label: OrderStatusMap[currentStatus].label },
    ...transitions.map(status => ({
      value: status,
      label: OrderStatusMap[status].label
    }))
  ]
})

/**
 * Get status badge variant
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
 * Handle status change
 */
async function handleStatusChange(status: string | number | null): Promise<void> {
  if (props.order && status && status !== props.order.status) {
    await orderStore.updateStatus(props.order.id, status as OrderStatus)
  }
}

/**
 * Format date string
 */
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleString()
}

/**
 * Format currency
 */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount)
}

/**
 * Get status timeline for order
 */
function getStatusTimeline(status: OrderStatus): { label: string; completed: boolean; current: boolean }[] {
  const statuses = [
    OrderStatus.Pending,
    OrderStatus.Approved,
    OrderStatus.Shipped,
    OrderStatus.Delivered
  ]
  
  const currentIndex = statuses.indexOf(status)
  const isCancelled = status === OrderStatus.Cancelled
  
  return statuses.map((s, index) => ({
    label: OrderStatusMap[s].label,
    completed: !isCancelled && index < currentIndex,
    current: s === status
  }))
}
</script>

<template>
  <BaseModal
    v-model="isOpen"
    :title="order ? `${t('orders.orderDetails')} - ${order.orderNumber}` : t('orders.orderDetails')"
    size="lg"
    @close="emit('close')"
  >
    <div v-if="order" class="order-detail">
      <!-- ==================== 当前状态 ==================== -->
      <div class="section-card status-section-card">
        <h3 class="section-title">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="9" r="7" stroke="currentColor" stroke-width="1.5"/>
            <path d="M9 4.5V9L12 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          当前状态
        </h3>
        
        <!-- Status Timeline -->
        <div v-if="order.status !== OrderStatus.Cancelled" class="status-timeline">
          <div
            v-for="(step, index) in getStatusTimeline(order.status)"
            :key="step.label"
            class="timeline-step"
            :class="{ completed: step.completed, current: step.current }"
          >
            <div class="step-indicator">
              <svg v-if="step.completed" width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6L5 9L10 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
              <span v-else>{{ index + 1 }}</span>
            </div>
            <span class="step-label">{{ step.label }}</span>
          </div>
        </div>

        <!-- Cancelled Banner -->
        <div v-if="order.status === OrderStatus.Cancelled" class="cancelled-banner">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5"/>
            <path d="M7 7L13 13M13 7L7 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <span>This order has been cancelled</span>
        </div>

        <!-- Status Info -->
        <div class="status-info-row">
          <div class="status-display">
            <label class="field-label">状态</label>
            <div class="status-control">
              <StatusBadge
                :status="getStatusLabel(order.status)"
                :variant="getStatusVariant(order.status)"
                size="lg"
                dot
              />
              <BaseSelect
                v-if="availableStatusOptions.length > 1"
                :model-value="order.status"
                :options="availableStatusOptions"
                @update:model-value="handleStatusChange"
              />
            </div>
          </div>
          <div class="dates-display">
            <div class="date-item">
              <span class="date-label">创建时间:</span>
              <span class="date-value">{{ formatDate(order.createdAt) }}</span>
            </div>
            <div class="date-item">
              <span class="date-label">更新时间:</span>
              <span class="date-value">{{ formatDate(order.updatedAt) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== 客户信息 ==================== -->
      <div class="section-card">
        <h3 class="section-title">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="9" cy="5" r="3" stroke="currentColor" stroke-width="1.5"/>
            <path d="M3 16C3 12.134 5.686 9 9 9C12.314 9 15 12.134 15 16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          客户信息
        </h3>
        <div class="info-grid">
          <div class="info-item">
            <span class="info-label">客户姓名</span>
            <span class="info-value">{{ order.customerName }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">电子邮箱</span>
            <span class="info-value">{{ order.customerEmail }}</span>
          </div>
        </div>
      </div>

      <!-- ==================== 商品信息 ==================== -->
      <div class="section-card">
        <h3 class="section-title">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M3 5H15M3 9H15M3 13H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          商品信息 <span class="item-count">({{ order.items.length }} 件)</span>
        </h3>
        <table class="items-table">
          <thead>
            <tr>
              <th>{{ t('orders.product') }}</th>
              <th class="text-center">{{ t('orders.quantity') }}</th>
              <th class="text-right">{{ t('orders.unitPrice') }}</th>
              <th class="text-right">{{ t('orders.totalPrice') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in order.items" :key="item.id">
              <td>
                <span class="product-name">{{ item.productName }}</span>
                <span class="product-id">SKU: {{ item.productId }}</span>
              </td>
              <td class="text-center">{{ item.quantity }}</td>
              <td class="text-right">{{ formatCurrency(item.unitPrice) }}</td>
              <td class="text-right font-medium">{{ formatCurrency(item.totalPrice) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- ==================== 配送信息 ==================== -->
      <div class="section-card">
        <h3 class="section-title">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M9 9.5C10.1046 9.5 11 8.60457 11 7.5C11 6.39543 10.1046 5.5 9 5.5C7.89543 5.5 7 6.39543 7 7.5C7 8.60457 7.89543 9.5 9 9.5Z" stroke="currentColor" stroke-width="1.5"/>
            <path d="M9 16C9 16 15 11.5 15 7.5C15 4.18629 12.3137 1.5 9 1.5C5.68629 1.5 3 4.18629 3 7.5C3 11.5 9 16 9 16Z" stroke="currentColor" stroke-width="1.5"/>
          </svg>
          配送信息
        </h3>
        <div class="two-column-grid">
          <div class="address-section">
            <label class="field-label">配送地址</label>
            <div class="address">
              <p>{{ order.shippingAddress.street }}</p>
              <p>{{ order.shippingAddress.city }}, {{ order.shippingAddress.state }} {{ order.shippingAddress.postalCode }}</p>
              <p>{{ order.shippingAddress.country }}</p>
            </div>
          </div>
          <div class="payment-section">
            <label class="field-label">支付方式</label>
            <div class="payment-method">
              {{ order.paymentMethod }}
            </div>
          </div>
        </div>
      </div>

      <!-- ==================== 金额信息 ==================== -->
      <div class="section-card amount-card">
        <h3 class="section-title">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect x="2" y="4" width="14" height="10" rx="2" stroke="currentColor" stroke-width="1.5"/>
            <path d="M2 8H16" stroke="currentColor" stroke-width="1.5"/>
          </svg>
          金额信息
        </h3>
        <div class="amount-summary">
          <div class="summary-row">
            <span class="summary-label">商品小计</span>
            <span class="summary-value">{{ formatCurrency(order.subtotal) }}</span>
          </div>
          <div class="summary-row">
            <span class="summary-label">税费 (10%)</span>
            <span class="summary-value">{{ formatCurrency(order.tax) }}</span>
          </div>
          <div class="summary-divider"></div>
          <div class="summary-row total-row">
            <span class="summary-label">订单总计</span>
            <span class="summary-value total-value">{{ formatCurrency(order.total) }}</span>
          </div>
        </div>
      </div>

      <!-- ==================== 备注 ==================== -->
      <div v-if="order.notes" class="section-card">
        <h3 class="section-title">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M14 2H4C3.44772 2 3 2.44772 3 3V15C3 15.5523 3.44772 16 4 16H14C14.5523 16 15 15.5523 15 15V3C15 2.44772 14.5523 2 14 2Z" stroke="currentColor" stroke-width="1.5"/>
            <path d="M6 6H12M6 9H12M6 12H9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          备注
        </h3>
        <p class="notes-text">{{ order.notes }}</p>
      </div>
    </div>

    <template #footer>
      <BaseButton variant="ghost" @click="isOpen = false">
        {{ t('common.close') }}
      </BaseButton>
      <BaseButton variant="outline">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="margin-right: 0.5rem">
          <path d="M13 5V13C13 13.5523 12.5523 14 12 14H4C3.44772 14 3 13.5523 3 13V3C3 2.44772 3.44772 2 4 2H10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M5 11L11 5M11 5H7M11 5V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Export PDF
      </BaseButton>
      <BaseButton variant="primary">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style="margin-right: 0.5rem">
          <path d="M4 12V14H12V12M8 2V10M8 10L5 7M8 10L11 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        {{ t('orders.printInvoice') }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<style scoped>
.order-detail {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

/* ==================== Section Cards ==================== */
.section-card {
  background: white;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 12px;
  padding: 1.25rem;
  transition: box-shadow 0.2s ease;
}

.section-card:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.section-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.9375rem;
  font-weight: 600;
  color: var(--text-primary, #1f2937);
  margin: 0 0 1rem 0;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--border-color, #f3f4f6);
}

.section-title svg {
  color: var(--primary-color, #3b82f6);
}

.item-count {
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--text-secondary, #6b7280);
  margin-left: 0.25rem;
}

/* ==================== Status Section ==================== */
.status-section-card {
  background: linear-gradient(135deg, #f8fafc 0%, #ffffff 100%);
  border-color: var(--primary-color, #3b82f6);
  border-width: 2px;
}

.status-info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--border-color, #e5e7eb);
}

.status-display {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.dates-display {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  text-align: right;
}

.field-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--text-secondary, #6b7280);
  text-transform: uppercase;
  letter-spacing: 0.025em;
}

.status-control {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.date-item {
  font-size: 0.8125rem;
}

.date-label {
  color: var(--text-secondary, #6b7280);
  margin-right: 0.25rem;
}

.date-value {
  color: var(--text-primary, #1f2937);
  font-weight: 500;
}

/* ==================== Status Timeline ==================== */
.status-timeline {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  background: linear-gradient(to right, #f0fdf4, #ecfdf5, #f0f9ff, #eff6ff);
  border-radius: 8px;
  position: relative;
}

.status-timeline::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 2rem;
  right: 2rem;
  height: 2px;
  background: #e5e7eb;
  transform: translateY(-50%);
  z-index: 0;
}

.timeline-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  z-index: 1;
}

.step-indicator {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: white;
  border: 2px solid #e5e7eb;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 600;
  color: #9ca3af;
  transition: all 0.2s ease;
}

.timeline-step.completed .step-indicator {
  background: #059669;
  border-color: #059669;
  color: white;
}

.timeline-step.current .step-indicator {
  background: #3b82f6;
  border-color: #3b82f6;
  color: white;
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
}

.step-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: #6b7280;
}

.timeline-step.completed .step-label,
.timeline-step.current .step-label {
  color: #1f2937;
}

/* ==================== Cancelled Banner ==================== */
.cancelled-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  color: #dc2626;
  font-weight: 500;
}

/* ==================== Info Grid ==================== */
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.75rem;
  background: var(--bg-secondary, #f9fafb);
  border-radius: 8px;
}

.info-label {
  font-size: 0.75rem;
  color: var(--text-secondary, #6b7280);
  font-weight: 500;
}

.info-value {
  font-size: 0.875rem;
  color: var(--text-primary, #1f2937);
  font-weight: 500;
}

/* ==================== Two Column Grid ==================== */
.two-column-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1.5rem;
}

@media (max-width: 768px) {
  .two-column-grid {
    grid-template-columns: 1fr;
  }
}

.address-section,
.payment-section {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.address {
  font-size: 0.875rem;
  color: var(--text-primary, #1f2937);
  line-height: 1.6;
  padding: 0.75rem;
  background: var(--bg-secondary, #f9fafb);
  border-radius: 8px;
}

.address p {
  margin: 0;
}

.payment-method {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--text-primary, #1f2937);
  padding: 0.75rem;
  background: var(--bg-secondary, #f9fafb);
  border-radius: 8px;
}

/* ==================== Items Table ==================== */
.items-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

.items-table th {
  text-align: left;
  padding: 0.75rem;
  color: var(--text-secondary, #6b7280);
  font-weight: 500;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  background: var(--bg-secondary, #f9fafb);
}

.items-table td {
  padding: 0.75rem;
  color: var(--text-primary, #1f2937);
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  vertical-align: middle;
}

.items-table tbody tr:last-child td {
  border-bottom: none;
}

.items-table tbody tr:hover {
  background: var(--bg-secondary, #f9fafb);
}

.product-name {
  display: block;
  font-weight: 500;
}

.product-id {
  display: block;
  font-size: 0.75rem;
  color: var(--text-secondary, #9ca3af);
  margin-top: 0.125rem;
}

.text-center { text-align: center; }
.text-right { text-align: right; }
.font-medium { font-weight: 500; }

/* ==================== Amount Summary ==================== */
.amount-card {
  background: linear-gradient(135deg, #f8fafc 0%, #fefce8 100%);
  border-color: #fbbf24;
}

.amount-summary {
  max-width: 320px;
  margin-left: auto;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  font-size: 0.875rem;
  color: var(--text-secondary, #6b7280);
}

.summary-label {
  font-weight: 500;
}

.summary-value {
  font-weight: 500;
  color: var(--text-primary, #1f2937);
}

.summary-divider {
  height: 1px;
  background: var(--border-color, #e5e7eb);
  margin: 0.5rem 0;
}

.total-row {
  padding-top: 0.75rem;
  border-top: 2px solid var(--border-color, #e5e7eb);
  margin-top: 0.5rem;
}

.total-row .summary-label {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-primary, #1f2937);
}

.total-value {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--primary-color, #3b82f6);
}

/* ==================== Notes ==================== */
.notes-text {
  font-size: 0.875rem;
  color: var(--text-primary, #1f2937);
  margin: 0;
  line-height: 1.6;
  white-space: pre-wrap;
  padding: 0.75rem;
  background: var(--bg-secondary, #f9fafb);
  border-radius: 8px;
  border-left: 3px solid var(--primary-color, #3b82f6);
}

/* ==================== Responsive ==================== */
@media (max-width: 768px) {
  .status-info-row {
    flex-direction: column;
  }
  
  .dates-display {
    text-align: left;
  }
}
</style>
