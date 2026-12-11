<template>
  <div class="returns-page pb-4">
    <!-- Toast Notification -->
    <div
      v-if="toast.show"
      class="position-fixed top-0 end-0 p-3"
      style="z-index: 1090;">
      <div
        class="toast show align-items-center text-white border-0 shadow"
        :class="`bg-${toast.type}`"
        role="alert">
        <div class="d-flex">
          <div class="toast-body small fw-medium">{{ toast.message }}</div>
          <button
            type="button"
            class="btn-close btn-close-white me-2 m-auto"
            @click="toast.show = false"></button>
        </div>
      </div>
    </div>

    <!-- Header Actions & Navigation -->
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div class="d-flex align-items-center gap-2">
        <div class="returns-header-icon bg-danger text-white rounded-circle p-2 d-flex align-items-center justify-content-center shadow-sm">
          <i class="bi bi-arrow-left-right fs-5"></i>
        </div>
        <div>
          <h5 class="m-0 fw-bold">পণ্য ফেরত, এক্সচেঞ্জ ও রিটার্ন পলিসি</h5>
        </div>
      </div>

      <div class="d-flex align-items-center gap-2 flex-wrap">
        <button
          type="button"
          class="btn btn-sm btn-white border shadow-sm d-inline-flex align-items-center gap-1 px-3 py-1.5 text-secondary"
          @click="refreshAll">
          <i class="bi bi-arrow-clockwise text-primary" :class="{ 'spin-anim': loadingSales || loadingPurchases }"></i>
          <span>রিফ্রেশ</span>
        </button>
      </div>
    </div>

    <!-- Navigation Pills / Tabs -->
    <div class="return-tabs-bar mb-3">
      <ul class="nav nav-pills return-nav-pills gap-2 flex-nowrap overflow-auto py-1" role="tablist">
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link text-nowrap d-inline-flex align-items-center gap-2 py-2 px-3 small fw-semibold"
            :class="{ active: activeTab === 'sales_return' }"
            @click="activeTab = 'sales_return'">
            <i class="bi bi-arrow-return-left tab-icon text-danger"></i>
            <span>বিক্রয় ফেরত তালিকা</span>
            <span class="badge rounded-pill tab-count">{{ toBengaliNumber(salesReturnsList.length) }}</span>
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link text-nowrap d-inline-flex align-items-center gap-2 py-2 px-3 small fw-semibold"
            :class="{ active: activeTab === 'new_sales_return' }"
            @click="openNewSalesReturnTab">
            <i class="bi bi-plus-circle-fill tab-icon text-success"></i>
            <span>নতুন বিক্রয় ফেরত / এক্সচেঞ্জ</span>
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link text-nowrap d-inline-flex align-items-center gap-2 py-2 px-3 small fw-semibold"
            :class="{ active: activeTab === 'purchase_return' }"
            @click="activeTab = 'purchase_return'">
            <i class="bi bi-truck tab-icon text-primary"></i>
            <span>ক্রয় ফেরত তালিকা</span>
            <span class="badge rounded-pill tab-count">{{ toBengaliNumber(purchaseReturnsList.length) }}</span>
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link text-nowrap d-inline-flex align-items-center gap-2 py-2 px-3 small fw-semibold"
            :class="{ active: activeTab === 'new_purchase_return' }"
            @click="openNewPurchaseReturnTab">
            <i class="bi bi-box-arrow-left tab-icon text-info"></i>
            <span>নতুন ক্রয় ফেরত</span>
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button
            type="button"
            class="nav-link text-nowrap d-inline-flex align-items-center gap-2 py-2 px-3 small fw-semibold"
            :class="{ active: activeTab === 'policy' }"
            @click="activeTab = 'policy'">
            <i class="bi bi-shield-check tab-icon text-warning"></i>
            <span>দোকানের রিটার্ন পলিসি</span>
          </button>
        </li>
      </ul>
    </div>

    <!-- Tab 1: বিক্রয় ফেরত ও এক্সচেঞ্জ তালিকা -->
    <div v-show="activeTab === 'sales_return'">
      <div class="card border shadow-sm">
        <div class="card-header bg-transparent border-bottom py-2.5 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-clock-history text-danger fs-5"></i>
            <h6 class="m-0 fw-bold">বিক্রয় ফেরত ও এক্সচেঞ্জ রেকর্ড</h6>
            <span class="badge bg-danger-subtle text-danger border border-danger-subtle small">
              মোট {{ toBengaliNumber(salesReturnsList.length) }} টি
            </span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <input
              v-model.trim="salesSearch"
              type="text"
              class="form-control form-control-sm"
              placeholder="রিটার্ন নং, ইনভয়েস বা কাস্টমার..."
              style="min-width: 220px;" />
          </div>
        </div>

        <div class="card-body p-0">
          <div v-if="loadingSales" class="text-center py-5">
            <div class="spinner-border text-danger" role="status"></div>
            <div class="text-muted small mt-2">তথ্য লোড হচ্ছে...</div>
          </div>
          <div v-else-if="filteredSalesReturns.length === 0" class="text-center py-5 text-muted small">
            <i class="bi bi-inbox fs-3 d-block mb-1"></i>
            এখনও কোনো বিক্রয় ফেরত বা এক্সচেঞ্জ রেকর্ড নেই।
          </div>
          <div v-else class="table-responsive">
            <table class="table table-hover align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">#</th>
                  <th>রিটার্ন নং ও তারিখ</th>
                  <th>মূল ইনভয়েস ও গ্রাহক</th>
                  <th>ধরন</th>
                  <th class="text-end">ফেরত মূল্য</th>
                  <th class="text-end">এক্সচেঞ্জ মূল্য</th>
                  <th class="text-end">সমন্বয় (ক্যাশ/বকেয়া)</th>
                  <th class="text-end pe-3">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(ret, idx) in filteredSalesReturns" :key="ret.id">
                  <td class="ps-3 text-muted">{{ toBengaliNumber(idx + 1) }}</td>
                  <td>
                    <div class="font-monospace fw-bold text-danger">{{ ret.returnNumber }}</div>
                    <small class="text-muted">{{ formatDate(ret.returnDate) }}</small>
                  </td>
                  <td>
                    <div class="font-monospace fw-semibold text-primary">{{ ret.invoiceNumber || `INV-${ret.saleId}` }}</div>
                    <small class="text-muted">{{ ret.customerName || 'সাধারণ খদ্দের' }}</small>
                  </td>
                  <td>
                    <span
                      class="badge"
                      :class="ret.returnType === 'store_credit' ? 'bg-success-subtle text-success border border-success-subtle' : ret.returnType === 'exchange' ? 'bg-info-subtle text-info border border-info-subtle' : ret.returnType === 'due_adjustment' ? 'bg-warning-subtle text-warning border border-warning-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle'">
                      {{ returnTypeLabel(ret.returnType) }}
                    </span>
                    <div class="text-muted" style="font-size: 11px;">
                      {{ toBengaliNumber(ret.items?.length || 0) }} টি ফেরত
                    </div>
                  </td>
                  <td class="text-end fw-semibold">৳ {{ toBengaliNumber(formatAmount(ret.returnTotal)) }}</td>
                  <td class="text-end">
                    <span v-if="ret.returnType === 'store_credit'">
                      <span v-if="ret.creditUsed" class="badge bg-secondary-subtle text-secondary">ব্যবহৃত</span>
                      <router-link
                        v-else
                        :to="`/sales?creditId=${ret.id}`"
                        class="btn btn-xs btn-success text-white py-0.5 px-2 text-decoration-none">
                        <i class="bi bi-cart-check me-1"></i>POS-এ ব্যবহার
                      </router-link>
                    </span>
                    <span v-else-if="Number(ret.exchangeTotal) > 0" class="text-primary fw-semibold">
                      ৳ {{ toBengaliNumber(formatAmount(ret.exchangeTotal)) }}
                    </span>
                    <span v-else class="text-muted">-</span>
                  </td>
                  <td class="text-end">
                    <div v-if="Number(ret.creditAmount) > 0" class="text-success fw-semibold">
                      ক্রেডিট: ৳ {{ toBengaliNumber(formatAmount(ret.creditAmount)) }}
                    </div>
                    <div v-if="Number(ret.refundAmount) > 0" class="text-danger fw-semibold">
                      রিফান্ড: ৳ {{ toBengaliNumber(formatAmount(ret.refundAmount)) }}
                    </div>
                    <div v-if="Number(ret.paidAmount) > 0" class="text-success fw-semibold">
                      আদায়: ৳ {{ toBengaliNumber(formatAmount(ret.paidAmount)) }}
                    </div>
                    <div v-if="Number(ret.dueAdjustedAmount) > 0" class="text-warning fw-semibold">
                      বকেয়া কম: ৳ {{ toBengaliNumber(formatAmount(ret.dueAdjustedAmount)) }}
                    </div>
                  </td>
                  <td class="text-end pe-3">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-danger py-1 px-2"
                      title="রিটার্ন বাতিল ও স্টক রিভার্স করুন"
                      @click="cancelSalesReturn(ret.id)">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 2: নতুন বিক্রয় ফেরত / এক্সচেঞ্জ (Inline Tab, No Popup) -->
    <div v-show="activeTab === 'new_sales_return'">
      <div class="card border shadow-sm">
        <div class="card-header bg-transparent border-bottom py-2.5 d-flex align-items-center justify-content-between">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-arrow-return-left text-danger fs-5"></i>
            <h6 class="m-0 fw-bold">নতুন বিক্রয় ফেরত / এক্সচেঞ্জ এন্ট্রি</h6>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="activeTab = 'sales_return'">
            তালিকায় ফিরুন
          </button>
        </div>
        <div class="card-body p-3 p-md-4 small">
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label fw-semibold">বিক্রয় ইনভয়েস নির্বাচন করুন *</label>
              <Select
                v-model="srForm.saleId"
                :options="salesSelectOptions"
                value-key="id"
                label="displayLabel"
                size="sm"
                :searchable="true"
                :clearable="true"
                parentclass="mb-0"
                placeholder="ইনভয়েস নং, কাস্টমারের নাম বা মোবাইল দিয়ে খুঁজুন..."
                no-options-text="কোনো বিক্রয় ইনভয়েস পাওয়া যায়নি"
                @change="loadSaleInvoice" />
            </div>
            <div class="col-md-3">
              <label class="form-label fw-semibold">ফেরতের ধরন *</label>
              <select v-model="srForm.returnType" class="form-select form-select-sm">
                <option value="store_credit">স্টোর ক্রেডিট / এক্সচেঞ্জ ভাউচার</option>
                <option value="cash_refund">নগদ টাকা রিফান্ড</option>
                <option value="due_adjustment">বকেয়া সমন্বয়</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label fw-semibold">তারিখ</label>
              <input v-model="srForm.returnDate" type="date" class="form-control form-control-sm" />
            </div>
          </div>

          <!-- ফেরত পণ্যের তালিকা -->
          <div v-if="selectedSale" class="mb-3">
            <div class="fw-bold mb-1 text-danger">
              ফেরত আসা পণ্যসমূহ (মূল বকেয়া: ৳{{ toBengaliNumber(formatAmount(selectedSale.dueAmount)) }})
            </div>
            <div class="table-responsive border rounded">
              <table class="table table-sm align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th>পণ্য</th>
                    <th class="text-center">ফেরতযোগ্য</th>
                    <th style="width: 130px;">ভালো (স্টকে যোগ)</th>
                    <th style="width: 130px;">নষ্ট / ড্যামেজড</th>
                    <th class="text-end">দর</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in srForm.items" :key="item.saleItemId">
                    <td>{{ item.name }}</td>
                    <td class="text-center fw-semibold">{{ toBengaliNumber(item.returnableQuantity) }}</td>
                    <td>
                      <input
                        v-model.number="item.goodQty"
                        type="number"
                        min="0"
                        :max="item.returnableQuantity - (Number(item.damagedQty) || 0)"
                        class="form-control form-control-sm border-success" />
                    </td>
                    <td>
                      <input
                        v-model.number="item.damagedQty"
                        type="number"
                        min="0"
                        :max="item.returnableQuantity - (Number(item.goodQty) || 0)"
                        class="form-control form-control-sm border-danger" />
                    </td>
                    <td class="text-end">৳ {{ toBengaliNumber(formatAmount(item.unitPrice)) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- স্টোর ক্রেডিট তথ্য -->
          <div v-if="srForm.returnType === 'store_credit'" class="alert alert-success py-2 px-3 small mb-3">
            <i class="bi bi-ticket-perforated me-1"></i>
            <strong>স্টোর ক্রেডিট / এক্সচেঞ্জ ভাউচার:</strong> রিটার্ন সেভ করলে ফেরত মূল্যের সমান ক্রেডিট তৈরি হবে, যা <strong>বিক্রয় (POS)</strong> পেজে নতুন যেকোনো পণ্য কেনার সময় বিল থেকে বাদ দেওয়া যাবে।
          </div>

          <!-- লাইভ হিসাব সারাংশ -->
          <div class="p-3 border rounded mb-3">
            <div class="d-flex justify-content-between">
              <span>ফেরত পণ্যের মোট মূল্য:</span>
              <strong class="text-danger fs-6">৳ {{ toBengaliNumber(formatAmount(srReturnTotal)) }}</strong>
            </div>
          </div>

          <div class="row g-3 mb-3">
            <div class="col-md-4">
              <label class="form-label fw-semibold">পেমেন্ট মাধ্যম</label>
              <select v-model="srForm.paymentMethod" class="form-select form-select-sm">
                <option value="cash">নগদ (Cash)</option>
                <option value="bkash">বিকাশ</option>
                <option value="nagad">নগদ (Nagad)</option>
                <option value="bank">ব্যাংক</option>
              </select>
            </div>
            <div class="col-md-8">
              <label class="form-label fw-semibold">ফেরতের কারণ</label>
              <input v-model="srForm.reason" type="text" class="form-control form-control-sm" placeholder="যেমন: সাইজ পরিবর্তন / ত্রুটিযুক্ত পণ্য" />
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-sm btn-secondary px-3" @click="activeTab = 'sales_return'">বাতিল</button>
            <button type="button" class="btn btn-sm btn-danger px-4 fw-semibold" :disabled="submitting" @click="submitSalesReturn">
              {{ submitting ? 'সংরক্ষণ হচ্ছে...' : 'রিটার্ন নিশ্চিত করুন' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 3: ক্রয় ফেরত তালিকা -->
    <div v-show="activeTab === 'purchase_return'">
      <div class="card border shadow-sm">
        <div class="card-header bg-transparent border-bottom py-2.5 d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-truck text-primary fs-5"></i>
            <h6 class="m-0 fw-bold">সরবরাহকারী ক্রয় ফেরত (Debit Note)</h6>
            <span class="badge bg-primary-subtle text-primary border border-primary-subtle small">
              মোট {{ toBengaliNumber(purchaseReturnsList.length) }} টি
            </span>
          </div>
          <input
            v-model.trim="purchaseSearch"
            type="text"
            class="form-control form-control-sm"
            placeholder="রিটার্ন নং, চালান বা সাপ্লায়ার..."
            style="min-width: 220px;" />
        </div>

        <div class="card-body p-0">
          <div v-if="loadingPurchases" class="text-center py-5">
            <div class="spinner-border text-primary" role="status"></div>
            <div class="text-muted small mt-2">তথ্য লোড হচ্ছে...</div>
          </div>
          <div v-else-if="filteredPurchaseReturns.length === 0" class="text-center py-5 text-muted small">
            <i class="bi bi-inbox fs-3 d-block mb-1"></i>
            এখনও কোনো ক্রয় ফেরত রেকর্ড নেই।
          </div>
          <div v-else class="table-responsive">
            <table class="table table-hover align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th class="ps-3">#</th>
                  <th>রিটার্ন নং ও তারিখ</th>
                  <th>ক্রয় চালান ও সাপ্লায়ার</th>
                  <th>ধরন</th>
                  <th class="text-end">মোট ফেরত</th>
                  <th class="text-end">সমন্বয়</th>
                  <th class="text-end pe-3">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(pr, idx) in filteredPurchaseReturns" :key="pr.id">
                  <td class="ps-3 text-muted">{{ toBengaliNumber(idx + 1) }}</td>
                  <td>
                    <div class="font-monospace fw-bold text-primary">{{ pr.returnNumber }}</div>
                    <small class="text-muted">{{ formatDate(pr.returnDate) }}</small>
                  </td>
                  <td>
                    <div class="font-monospace fw-semibold">{{ pr.challanNumber || `PUR-${pr.purchaseId}` }}</div>
                    <small class="text-muted">{{ pr.supplierName || 'সাধারণ সরবরাহকারী' }}</small>
                  </td>
                  <td>
                    <span class="badge bg-primary-subtle text-primary border border-primary-subtle">
                      {{ pr.returnType === 'cash_refund' ? 'নগদ ফেরত' : 'বকেয়া দেনা সমন্বয়' }}
                    </span>
                  </td>
                  <td class="text-end fw-bold">৳ {{ toBengaliNumber(formatAmount(pr.returnTotal)) }}</td>
                  <td class="text-end">
                    <div v-if="Number(pr.dueAdjustedAmount) > 0" class="text-success">
                      দেনা কম: ৳ {{ toBengaliNumber(formatAmount(pr.dueAdjustedAmount)) }}
                    </div>
                    <div v-if="Number(pr.refundAmount) > 0" class="text-primary">
                      নগদ প্রাপ্তি: ৳ {{ toBengaliNumber(formatAmount(pr.refundAmount)) }}
                    </div>
                  </td>
                  <td class="text-end pe-3">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-danger py-1 px-2"
                      title="ক্রয় ফেরত বাতিল করুন"
                      @click="cancelPurchaseReturn(pr.id)">
                      <i class="bi bi-trash"></i>
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 4: নতুন ক্রয় ফেরত (Inline Tab, No Popup) -->
    <div v-show="activeTab === 'new_purchase_return'">
      <div class="card border shadow-sm">
        <div class="card-header bg-transparent border-bottom py-2.5 d-flex align-items-center justify-content-between">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-box-arrow-left text-primary fs-5"></i>
            <h6 class="m-0 fw-bold">নতুন ক্রয় ফেরত (সাপ্লায়ার ডেবিট নোট)</h6>
          </div>
          <button type="button" class="btn btn-sm btn-outline-secondary" @click="activeTab = 'purchase_return'">
            তালিকায় ফিরুন
          </button>
        </div>
        <div class="card-body p-3 p-md-4 small">
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label class="form-label fw-semibold">ক্রয় চালান নির্বাচন করুন *</label>
              <Select
                v-model="prForm.purchaseId"
                :options="purchaseSelectOptions"
                value-key="id"
                label="displayLabel"
                size="sm"
                :searchable="true"
                :clearable="true"
                parentclass="mb-0"
                placeholder="চালান নং বা সাপ্লায়ারের নাম দিয়ে খুঁজুন..."
                no-options-text="কোনো ক্রয় চালান পাওয়া যায়নি"
                @change="loadPurchaseChallan" />
            </div>
            <div class="col-md-3">
              <label class="form-label fw-semibold">সমন্বয়ের ধরন</label>
              <select v-model="prForm.returnType" class="form-select form-select-sm">
                <option value="due_adjustment">বকেয়া দেনা সমন্বয়</option>
                <option value="cash_refund">নগদ টাকা ফেরত</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label fw-semibold">তারিখ</label>
              <input v-model="prForm.returnDate" type="date" class="form-control form-control-sm" />
            </div>
          </div>

          <div v-if="selectedPurchase" class="mb-3">
            <div class="fw-bold mb-1 text-primary">
              ফেরত পাঠানো পণ্যসমূহ (বকেয়া দেনা: ৳{{ toBengaliNumber(formatAmount(selectedPurchase.dueAmount)) }})
            </div>
            <div class="table-responsive border rounded">
              <table class="table table-sm align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th>পণ্য</th>
                    <th class="text-center">ফেরতযোগ্য</th>
                    <th style="width: 100px;">পরিমাণ</th>
                    <th class="text-end">ক্রয় দর</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="item in prForm.items" :key="item.purchaseItemId">
                    <td>{{ item.name }}</td>
                    <td class="text-center">{{ toBengaliNumber(item.returnableQuantity) }}</td>
                    <td>
                      <input
                        v-model.number="item.quantity"
                        type="number"
                        min="0"
                        :max="item.returnableQuantity"
                        class="form-control form-control-sm" />
                    </td>
                    <td class="text-end">৳ {{ toBengaliNumber(formatAmount(item.unitPrice)) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="d-flex justify-content-between p-2.5 border rounded bg-light mb-3 fw-bold">
            <span>মোট ক্রয় ফেরত মূল্য:</span>
            <span class="text-primary">৳ {{ toBengaliNumber(formatAmount(prReturnTotal)) }}</span>
          </div>

          <div class="mb-3">
            <label class="form-label fw-semibold">ফেরতের কারণ</label>
            <input v-model="prForm.reason" type="text" class="form-control form-control-sm" placeholder="যেমন: ত্রুটিযুক্ত মাল" />
          </div>

          <div class="d-flex justify-content-end gap-2">
            <button type="button" class="btn btn-sm btn-secondary px-3" @click="activeTab = 'purchase_return'">বাতিল</button>
            <button type="button" class="btn btn-sm btn-primary px-4 fw-semibold" :disabled="submitting" @click="submitPurchaseReturn">
              {{ submitting ? 'সংরক্ষণ হচ্ছে...' : 'ক্রয় ফেরত নিশ্চিত করুন' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Tab 5: দোকানের রিটার্ন পলিসি -->
    <div v-show="activeTab === 'policy'">
      <div class="row g-3">
        <div class="col-12 col-lg-7">
          <div class="card border shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-2.5 d-flex align-items-center justify-content-between">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-shield-check text-warning fs-5"></i>
                <h6 class="m-0 fw-bold">দোকানের রিটার্ন ও এক্সচেঞ্জ নীতিমালা</h6>
              </div>
              <button
                type="button"
                class="btn btn-sm btn-warning fw-semibold px-3 py-1 shadow-sm"
                :disabled="savingPolicy"
                @click="savePolicy">
                <i class="bi bi-check2 me-1"></i>
                <span>{{ savingPolicy ? 'সংরক্ষণ হচ্ছে...' : 'পলিসি সংরক্ষণ করুন' }}</span>
              </button>
            </div>

            <div class="card-body p-3 p-md-4">
              <div class="row g-3">
                <div class="col-12 col-md-6">
                  <label class="form-label small fw-semibold">পণ্য পরিবর্তনের সময়সীমা</label>
                  <div class="input-group input-group-sm">
                    <input v-model.number="policyForm.returnDays" type="number" min="0" class="form-control" />
                    <span class="input-group-text">দিন পর্যন্ত</span>
                  </div>
                </div>

                <div class="col-12 col-md-6">
                  <label class="form-label small fw-semibold">টাকা রিফান্ড পলিসি</label>
                  <select v-model="policyForm.refundType" class="form-select form-select-sm">
                    <option value="exchange_only">শুধুমাত্র পণ্য পরিবর্তন (Exchange Only)</option>
                    <option value="cash_refund">নগদ টাকা ফেরত ও পরিবর্তন</option>
                    <option value="store_credit">স্টোর ক্রেডিট / বকেয়া সমন্বয়</option>
                  </select>
                </div>

                <div class="col-12">
                  <div class="form-check form-switch mt-2">
                    <input v-model="policyForm.requireMemo" class="form-check-input" type="checkbox" id="memoCheck" />
                    <label class="form-check-label small fw-semibold" for="memoCheck">ক্যাশ মেমো প্রদর্শন বাধ্যতামূলক</label>
                  </div>
                  <div class="form-check form-switch mt-2">
                    <input v-model="policyForm.requireTag" class="form-check-input" type="checkbox" id="tagCheck" />
                    <label class="form-check-label small fw-semibold" for="tagCheck">পণ্যের মূল্য ট্যাগ ও বারকোড অক্ষত থাকতে হবে</label>
                  </div>
                  <div class="form-check form-switch mt-2">
                    <input v-model="policyForm.allowDiscountReturn" class="form-check-input" type="checkbox" id="discCheck" />
                    <label class="form-check-label small fw-semibold" for="discCheck">অফার বা ডিসকাউন্ট পণ্য পরিবর্তনযোগ্য</label>
                  </div>
                </div>

                <div class="col-12">
                  <label class="form-label small fw-semibold">ইনভয়েস ফুটার নোট</label>
                  <textarea v-model="policyForm.memoTerms" rows="4" class="form-control form-control-sm"></textarea>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="col-12 col-lg-5">
          <div class="card border shadow-sm h-100">
            <div class="card-header bg-transparent border-bottom py-2.5">
              <h6 class="m-0 fw-bold">ইনভয়েস প্রিভিউ (Live Preview)</h6>
            </div>
            <div class="card-body p-3">
              <div class="p-3 border rounded bg-light font-monospace small">
                <div class="text-center fw-bold border-bottom pb-2 mb-2">
                  {{ policyCompanyName }}
                </div>
                <div class="text-muted small mb-2 text-center">ক্যাশ মেমো / বিক্রয় চালান</div>
                <div class="fw-bold text-dark mb-1">
                  <i class="bi bi-info-circle me-1 text-primary"></i>রিটার্ন ও এক্সচেঞ্জ পলিসি:
                </div>
                <ul class="ps-3 mb-2 text-muted small">
                  <li>সময়সীমা: <strong>{{ toBengaliNumber(policyForm.returnDays) }} দিন</strong></li>
                  <li>রিফান্ড: <strong>{{ policyForm.refundType === 'exchange_only' ? 'শুধুমাত্র পণ্য বদল' : policyForm.refundType === 'cash_refund' ? 'নগদ টাকা ফেরত প্রযোজ্য' : 'স্টোর ক্রেডিট' }}</strong></li>
                  <li v-if="policyForm.requireMemo">ক্যাশ মেমো প্রদর্শন আবশ্যক</li>
                  <li v-if="policyForm.requireTag">মূল্য ট্যাগ অক্ষত থাকতে হবে</li>
                  <li>{{ policyForm.allowDiscountReturn ? 'অফারের পণ্য পরিবর্তনযোগ্য' : 'ডিসকাউন্ট পণ্য পরিবর্তনযোগ্য নহে' }}</li>
                </ul>
                <div v-if="policyForm.memoTerms" class="p-2 border rounded bg-white small text-secondary mt-2">
                  "{{ policyForm.memoTerms }}"
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import axios from "axios";
import Select from "@/components/Select.vue";
import { matchProductSearch } from "@/helpers/product-search";
import { onCatalogUpdated } from '@/helpers/catalog-sync';

const route = useRoute();
const activeTab = ref<"sales_return" | "new_sales_return" | "purchase_return" | "new_purchase_return" | "policy">("sales_return");

const toast = ref({ show: false, message: "", type: "success" as "success" | "danger" | "warning" });
function showToast(message: string, type: "success" | "danger" | "warning" = "success") {
  toast.value = { show: true, message, type };
  setTimeout(() => {
    toast.value.show = false;
  }, 3500);
}

const loadingSales = ref(false);
const salesReturnsList = ref<any[]>([]);
const salesSearch = ref("");

const loadingPurchases = ref(false);
const purchaseReturnsList = ref<any[]>([]);
const purchaseSearch = ref("");

const salesOptions = ref<any[]>([]);
const purchaseOptions = ref<any[]>([]);
const inventoryItems = ref<any[]>([]);

const salesSelectOptions = computed(() =>
  salesOptions.value.map((s) => ({
    ...s,
    displayLabel: `${s.invoiceNumber} — ${s.customerName || "নগদ"}${s.customerMobile ? ` (${s.customerMobile})` : ""} — ৳${formatAmount(s.totalAmount)}`
  }))
);

const purchaseSelectOptions = computed(() =>
  purchaseOptions.value.map((p) => ({
    ...p,
    displayLabel: `${p.challanNumber || `PUR-${p.id}`} — ${p.supplierName || p.supplier?.name || "সাপ্লায়ার"} — ৳${formatAmount(p.totalAmount)}`
  }))
);
const exchangeBarcodeQuery = ref("");
const selectedExchangeSubCategoryId = ref<number | null>(null);
const selectedExchangeProduct = ref<any>(null);
const exchangeSelectResetKey = ref(0);

const exchangeSubCategoryOptions = computed(() => {
  const map = new Map<number, string>();
  inventoryItems.value.forEach((it) => {
    if (it.subCategoryId && (it.subCategory?.name || it.subCategoryName)) {
      map.set(Number(it.subCategoryId), it.subCategory?.name || it.subCategoryName);
    }
  });
  return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
});

const exchangeProductOptions = computed(() => {
  let list = inventoryItems.value;
  if (selectedExchangeSubCategoryId.value) {
    list = list.filter((it) => Number(it.subCategoryId) === Number(selectedExchangeSubCategoryId.value));
  }
  return list.map((it) => ({
    ...it,
    displayName: `${it.name} (${it.barcode || it.code || `#${it.id}`}) — ৳${it.sellingPrice}`
  }));
});

function filterExchangeProduct(option: any, _label: string, search: string) {
  return matchProductSearch(option, search);
}

const submitting = ref(false);
const selectedSale = ref<any>(null);
const srForm = ref({
  saleId: null as number | null,
  returnType: "store_credit" as "store_credit" | "cash_refund" | "due_adjustment",
  returnDate: new Date().toISOString().slice(0, 10),
  paymentMethod: "cash",
  reason: "",
  items: [] as any[]
});

const selectedPurchase = ref<any>(null);
const prForm = ref({
  purchaseId: null as number | null,
  returnType: "due_adjustment" as "cash_refund" | "due_adjustment",
  returnDate: new Date().toISOString().slice(0, 10),
  paymentMethod: "cash",
  reason: "",
  items: [] as any[]
});

const savingPolicy = ref(false);
const policyCompanyName = ref("আমাদের শোরুম");
const policyForm = ref({
  returnDays: 7,
  refundType: "exchange_only",
  requireMemo: true,
  requireTag: true,
  allowDiscountReturn: false,
  memoTerms: "বিক্রিত পণ্য ৭ দিনের মধ্যে ক্যাশ মেমোসহ পরিবর্তনযোগ্য। ব্যবহৃত বা ধোয়া পণ্য ফেরত নেওয়া হয় না।"
});

function toBengaliNumber(val: number | string | undefined | null): string {
  if (val === undefined || val === null || val === "") return "০";
  const digits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(val).replace(/[0-9]/g, (w) => digits[+w]);
}

function formatAmount(val: number | string | undefined | null): string {
  const num = Number(val) || 0;
  return num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(d: string | undefined): string {
  if (!d) return "-";
  try {
    return new Date(d).toLocaleDateString("bn-BD", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return d;
  }
}

function returnTypeLabel(type: string): string {
  if (type === "store_credit") return "স্টোর ক্রেডিট";
  if (type === "exchange") return "এক্সচেঞ্জ";
  if (type === "due_adjustment") return "বকেয়া সমন্বয়";
  return "নগদ রিফান্ড";
}

const filteredSalesReturns = computed(() => {
  if (!salesSearch.value) return salesReturnsList.value;
  const q = salesSearch.value.toLowerCase();
  return salesReturnsList.value.filter((r) =>
    (r.returnNumber || "").toLowerCase().includes(q) ||
    (r.invoiceNumber || "").toLowerCase().includes(q) ||
    (r.customerName || "").toLowerCase().includes(q)
  );
});

const filteredPurchaseReturns = computed(() => {
  if (!purchaseSearch.value) return purchaseReturnsList.value;
  const q = purchaseSearch.value.toLowerCase();
  return purchaseReturnsList.value.filter((r) =>
    (r.returnNumber || "").toLowerCase().includes(q) ||
    (r.challanNumber || "").toLowerCase().includes(q) ||
    (r.supplierName || "").toLowerCase().includes(q)
  );
});

const srReturnTotal = computed(() =>
  srForm.value.items.reduce(
    (sum, i) => sum + ((Number(i.goodQty) || 0) + (Number(i.damagedQty) || 0)) * (Number(i.unitPrice) || 0),
    0
  )
);

const prReturnTotal = computed(() =>
  prForm.value.items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0), 0)
);

async function fetchSalesReturns() {
  loadingSales.value = true;
  try {
    const res = await axios.get("/api/returns/sales");
    salesReturnsList.value = res.data?.data || [];
  } catch {
    showToast("বিক্রয় ফেরত তালিকা লোড করা যায়নি", "danger");
  } finally {
    loadingSales.value = false;
  }
}

async function fetchPurchaseReturns() {
  loadingPurchases.value = true;
  try {
    const res = await axios.get("/api/returns/purchases");
    purchaseReturnsList.value = res.data?.data || [];
  } catch {
    showToast("ক্রয় ফেরত তালিকা লোড করা যায়নি", "danger");
  } finally {
    loadingPurchases.value = false;
  }
}

async function fetchPolicy() {
  try {
    const res = await axios.get("/api/returns/policy");
    const d = res.data?.data;
    if (d) {
      policyCompanyName.value = d.companyName || "আমাদের শোরুম";
      policyForm.value = {
        returnDays: d.returnDays ?? 7,
        refundType: d.refundType || "exchange_only",
        requireMemo: Boolean(d.requireMemo ?? true),
        requireTag: Boolean(d.requireTag ?? true),
        allowDiscountReturn: Boolean(d.allowDiscountReturn ?? false),
        memoTerms: d.memoTerms || ""
      };
    }
  } catch {
    /* keep defaults */
  }
}

async function savePolicy() {
  savingPolicy.value = true;
  try {
    await axios.put("/api/returns/policy", policyForm.value);
    showToast("রিটার্ন ও এক্সচেঞ্জ পলিসি সফলভাবে সংরক্ষিত হয়েছে!", "success");
  } catch (err: any) {
    showToast(err?.response?.data?.message || "পলিসি সংরক্ষণ করা যায়নি", "danger");
  } finally {
    savingPolicy.value = false;
  }
}

async function openNewSalesReturnTab() {
  activeTab.value = "new_sales_return";
  selectedSale.value = null;
  srForm.value = {
    saleId: null,
    returnType: "store_credit",
    returnDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "cash",
    reason: "",
    items: []
  };
  try {
    const [sRes, iRes] = await Promise.all([
      axios.get("/api/inventory/sales"),
      axios.get("/api/inventory/items")
    ]);
    salesOptions.value = sRes.data?.data || [];
    inventoryItems.value = iRes.data?.data || [];
  } catch {
    showToast("ইনভয়েস তালিকা লোড করা যায়নি", "danger");
  }
}

async function loadSaleInvoice() {
  if (!srForm.value.saleId) {
    selectedSale.value = null;
    srForm.value.items = [];
    return;
  }
  try {
    const res = await axios.get(`/api/returns/sales/invoice/${srForm.value.saleId}`);
    selectedSale.value = res.data?.data;
    srForm.value.items = (selectedSale.value?.items || [])
      .filter((i: any) => i.returnableQuantity > 0)
      .map((i: any) => ({
        saleItemId: i.id,
        itemId: i.itemId,
        name: i.name,
        returnableQuantity: i.returnableQuantity,
        goodQty: 0,
        damagedQty: 0,
        unitPrice: Number(i.unitPrice || 0)
      }));
  } catch {
    showToast("ইনভয়েসের বিস্তারিত লোড করা যায়নি", "danger");
  }
}

function addExchangeItemFromSearch(inv: any) {
  if (!inv || Number(inv.stockQuantity) <= 0) {
    showToast("এই পণ্যের স্টক নেই!", "warning");
    return;
  }
  const existing = srForm.value.exchangeItems.find((e) => e.itemId === inv.id);
  if (existing) {
    if (existing.quantity < Number(inv.stockQuantity)) {
      existing.quantity += 1;
    } else {
      showToast("সর্বোচ্চ স্টক পরিমাণ পূর্ণ হয়েছে", "warning");
    }
  } else {
    srForm.value.exchangeItems.push({
      itemId: inv.id,
      name: inv.name,
      barcode: inv.barcode || inv.code || "",
      maxStock: Number(inv.stockQuantity) || 0,
      quantity: 1,
      unitPrice: Number(inv.sellingPrice || 0)
    });
  }
}

function handleExchangeProductSelect(val: any) {
  if (!val) return;
  addExchangeItemFromSearch(val);
  selectedExchangeProduct.value = null;
  exchangeSelectResetKey.value += 1;
}

function handleExchangeBarcodeScan() {
  const q = exchangeBarcodeQuery.value.trim().toLowerCase();
  if (!q) return;
  const exact = inventoryItems.value.find(
    (i) => (i.barcode || "").toLowerCase() === q || (i.code || "").toLowerCase() === q
  );
  if (exact) {
    addExchangeItemFromSearch(exact);
    exchangeBarcodeQuery.value = "";
  } else {
    showToast("এই বারকোডের কোনো পণ্য পাওয়া যায়নি", "warning");
  }
}

async function submitSalesReturn() {
  const payloadItems: any[] = [];
  for (const i of srForm.value.items) {
    const g = Number(i.goodQty) || 0;
    const d = Number(i.damagedQty) || 0;
    if (g + d > i.returnableQuantity) {
      showToast(`"${i.name}" সর্বোচ্চ ${i.returnableQuantity} টি ফেরত নেওয়া যাবে`, "warning");
      return;
    }
    if (g > 0) {
      payloadItems.push({
        saleItemId: i.saleItemId,
        itemId: i.itemId,
        quantity: g,
        unitPrice: Number(i.unitPrice),
        condition: "good"
      });
    }
    if (d > 0) {
      payloadItems.push({
        saleItemId: i.saleItemId,
        itemId: i.itemId,
        quantity: d,
        unitPrice: Number(i.unitPrice),
        condition: "damaged"
      });
    }
  }

  if (!srForm.value.saleId || payloadItems.length === 0) {
    showToast("ইনভয়েস এবং অন্তত একটি ফেরত পণ্যের পরিমাণ দিন", "warning");
    return;
  }

  submitting.value = true;
  try {
    await axios.post("/api/returns/sales", {
      saleId: srForm.value.saleId,
      returnType: srForm.value.returnType,
      returnDate: srForm.value.returnDate,
      paymentMethod: srForm.value.paymentMethod,
      reason: srForm.value.reason,
      items: payloadItems
    });
    showToast("বিক্রয় ফেরত সফলভাবে সংরক্ষিত হয়েছে!", "success");
    activeTab.value = "sales_return";
    fetchSalesReturns();
  } catch (err: any) {
    showToast(err?.response?.data?.message || "বিক্রয় ফেরত সংরক্ষণ ব্যর্থ হয়েছে", "danger");
  } finally {
    submitting.value = false;
  }
}

async function cancelSalesReturn(id: number) {
  if (!confirm("আপনি কি এই বিক্রয় ফেরত বাতিল করতে চান? স্টক ও বকেয়া আগের অবস্থায় ফিরে যাবে।")) return;
  try {
    await axios.delete(`/api/returns/sales/${id}`);
    showToast("বিক্রয় ফেরত বাতিল ও স্টক সমন্বয় করা হয়েছে", "success");
    fetchSalesReturns();
  } catch (err: any) {
    showToast(err?.response?.data?.message || "বাতিল করা যায়নি", "danger");
  }
}

async function openNewPurchaseReturnTab() {
  activeTab.value = "new_purchase_return";
  selectedPurchase.value = null;
  prForm.value = {
    purchaseId: null,
    returnType: "due_adjustment",
    returnDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "cash",
    reason: "",
    items: []
  };
  try {
    const res = await axios.get("/api/inventory/purchases");
    purchaseOptions.value = res.data?.data || [];
  } catch {
    showToast("ক্রয় চালান তালিকা লোড করা যায়নি", "danger");
  }
}

async function loadPurchaseChallan() {
  if (!prForm.value.purchaseId) {
    selectedPurchase.value = null;
    prForm.value.items = [];
    return;
  }
  try {
    const res = await axios.get(`/api/returns/purchases/challan/${prForm.value.purchaseId}`);
    selectedPurchase.value = res.data?.data;
    prForm.value.items = (selectedPurchase.value?.items || [])
      .filter((i: any) => i.returnableQuantity > 0)
      .map((i: any) => ({
        purchaseItemId: i.id,
        itemId: i.itemId,
        name: i.name,
        returnableQuantity: i.returnableQuantity,
        quantity: 0,
        unitPrice: Number(i.unitCost || i.unitPriceWithVat || 0)
      }));
  } catch {
    showToast("ক্রয় চালানের বিস্তারিত লোড করা যায়নি", "danger");
  }
}

async function submitPurchaseReturn() {
  const chosen = prForm.value.items.filter((i) => Number(i.quantity) > 0);
  if (!prForm.value.purchaseId || chosen.length === 0) {
    showToast("ক্রয় চালান এবং অন্তত একটি ফেরত পণ্যের পরিমাণ দিন", "warning");
    return;
  }
  submitting.value = true;
  try {
    await axios.post("/api/returns/purchases", {
      purchaseId: prForm.value.purchaseId,
      returnType: prForm.value.returnType,
      returnDate: prForm.value.returnDate,
      paymentMethod: prForm.value.paymentMethod,
      reason: prForm.value.reason,
      items: chosen.map((i) => ({
        purchaseItemId: i.purchaseItemId,
        itemId: i.itemId,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice)
      }))
    });
    showToast("ক্রয় ফেরত সফলভাবে সংরক্ষিত হয়েছে!", "success");
    activeTab.value = "purchase_return";
    fetchPurchaseReturns();
  } catch (err: any) {
    showToast(err?.response?.data?.message || "ক্রয় ফেরত সংরক্ষণ ব্যর্থ হয়েছে", "danger");
  } finally {
    submitting.value = false;
  }
}

async function cancelPurchaseReturn(id: number) {
  if (!confirm("আপনি কি এই ক্রয় ফেরত বাতিল করতে চান? স্টক ও বকেয়া আগের অবস্থায় ফিরে যাবে।")) return;
  try {
    await axios.delete(`/api/returns/purchases/${id}`);
    showToast("ক্রয় ফেরত বাতিল ও স্টক সমন্বয় করা হয়েছে", "success");
    fetchPurchaseReturns();
  } catch (err: any) {
    showToast(err?.response?.data?.message || "বাতিল করা যায়নি", "danger");
  }
}

function refreshAll() {
  fetchSalesReturns();
  fetchPurchaseReturns();
  fetchPolicy();
}

onMounted(() => {
  onCatalogUpdated(() => { refreshAll(); });
  refreshAll();
  if (route.query.action === "new") {
    openNewSalesReturnTab();
  }
});
</script>

<style scoped>
.returns-header-icon {
  width: 38px;
  height: 38px;
}
.return-nav-pills .nav-link {
  color: #334155;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  transition: all 0.2s ease-in-out;
}
.return-nav-pills .nav-link:hover {
  background-color: #f8fafc;
  border-color: #cbd5e1;
  color: #0f172a;
}
.return-nav-pills .nav-link .tab-count {
  background-color: #f1f5f9;
  color: #475569;
  font-size: 11px;
  padding: 2px 7px;
}
.return-nav-pills .nav-link.active {
  background-color: #e11d48;
  border-color: #e11d48;
  color: #ffffff !important;
  box-shadow: 0 4px 10px rgba(225, 29, 72, 0.25);
}
.return-nav-pills .nav-link.active .tab-icon {
  color: #ffffff !important;
}
.return-nav-pills .nav-link.active .tab-count {
  background-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}
.spin-anim {
  animation: spin 0.8s linear infinite;
}
@keyframes spin {
  100% {
    transform: rotate(360deg);
  }
}
:global([data-bs-theme="dark"]) .return-nav-pills .nav-link,
:global(.theme-dark) .return-nav-pills .nav-link {
  background-color: #24252a !important;
  color: #9aa0a6 !important;
}
:global([data-bs-theme="dark"]) .return-nav-pills .nav-link.active,
:global(.theme-dark) .return-nav-pills .nav-link.active {
  background-color: #dc3545 !important;
  color: #ffffff !important;
}
</style>
