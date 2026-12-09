<template>
  <div class="reports-page pb-4">
    <!-- Header Actions & Period Selector (Standard Nexgen Page Layout) -->
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <!-- Left: Page Icon & Title -->
      <div class="d-flex align-items-center gap-2">
        <div class="reports-header-icon bg-primary text-white rounded-circle p-2 d-flex align-items-center justify-content-center shadow-sm">
          <i class="bi bi-graph-up fs-5"></i>
        </div>
        <div>
          <h5 class="m-0 fw-bold">রিপোর্টস ও আর্থিক বিবরণী</h5>
        </div>
      </div>

      <!-- Right: Period Selector & Action Buttons -->
      <div class="d-flex flex-wrap align-items-center gap-2">
        <!-- Floating Custom Period Dropdown -->
        <div class="position-relative" ref="dropdownRef">
          <button
            type="button"
            class="btn btn-sm btn-white border shadow-sm d-flex align-items-center gap-2 px-3 py-1.5 period-dropdown-btn"
            @click="isDropdownOpen = !isDropdownOpen">
            <i class="bi bi-calendar3 text-primary"></i>
            <span class="fw-semibold">{{ currentPeriodLabel }}</span>
            <i class="bi bi-chevron-down ms-1 text-muted small" :class="{ 'rotate-180': isDropdownOpen }"></i>
          </button>

          <!-- Floating Custom Dropdown Menu -->
          <div
            v-if="isDropdownOpen"
            class="dropdown-menu show shadow-lg border py-2 mt-1 period-floating-menu position-absolute end-0">
            <div class="dropdown-header text-uppercase small fw-bold text-muted px-3 py-1">
              সময়কাল নির্বাচন করুন
            </div>

            <button
              type="button"
              class="dropdown-item d-flex align-items-center justify-content-between px-3 py-2"
              :class="{ active: selectedPeriod === 'today' }"
              @click="selectPeriod('today')">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-sun text-warning"></i>
                <span>আজকের দিন</span>
              </div>
              <i v-if="selectedPeriod === 'today'" class="bi bi-check2 text-primary fw-bold"></i>
            </button>

            <button
              type="button"
              class="dropdown-item d-flex align-items-center justify-content-between px-3 py-2"
              :class="{ active: selectedPeriod === 'week' }"
              @click="selectPeriod('week')">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-calendar-week text-info"></i>
                <span>চলতি সপ্তাহ</span>
              </div>
              <i v-if="selectedPeriod === 'week'" class="bi bi-check2 text-primary fw-bold"></i>
            </button>

            <button
              type="button"
              class="dropdown-item d-flex align-items-center justify-content-between px-3 py-2"
              :class="{ active: selectedPeriod === 'month' }"
              @click="selectPeriod('month')">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-calendar-month text-primary"></i>
                <span>চলতি মাস</span>
              </div>
              <i v-if="selectedPeriod === 'month'" class="bi bi-check2 text-primary fw-bold"></i>
            </button>

            <button
              type="button"
              class="dropdown-item d-flex align-items-center justify-content-between px-3 py-2"
              :class="{ active: selectedPeriod === 'year' }"
              @click="selectPeriod('year')">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-calendar4 text-success"></i>
                <span>চলতি বছর</span>
              </div>
              <i v-if="selectedPeriod === 'year'" class="bi bi-check2 text-primary fw-bold"></i>
            </button>

            <div class="dropdown-divider my-1"></div>

            <button
              type="button"
              class="dropdown-item d-flex align-items-center justify-content-between px-3 py-2"
              :class="{ active: selectedPeriod === 'custom' }"
              @click="selectPeriod('custom')">
              <div class="d-flex align-items-center gap-2">
                <i class="bi bi-calendar-range text-secondary"></i>
                <span>কাস্টম তারিখ সীমা...</span>
              </div>
              <i v-if="selectedPeriod === 'custom'" class="bi bi-check2 text-primary fw-bold"></i>
            </button>
          </div>
        </div>

        <!-- Custom Date Inputs (when custom period is active) -->
        <div v-if="selectedPeriod === 'custom'" class="d-flex align-items-center gap-1.5 p-1 bg-light rounded border">
          <input
            v-model="customStartDate"
            type="date"
            class="form-control form-control-sm border-0"
            @change="fetchSummary" />
          <span class="text-muted small px-1">হতে</span>
          <input
            v-model="customEndDate"
            type="date"
            class="form-control form-control-sm border-0"
            @change="fetchSummary" />
        </div>

        <!-- Reload Button -->
        <button
          type="button"
          class="btn btn-sm btn-white border shadow-sm d-inline-flex align-items-center gap-1.5 px-3 py-1.5 text-secondary"
          title="তথ্য রিফ্রেশ করুন"
          :disabled="loadingSummary"
          @click="fetchSummary">
          <i class="bi bi-arrow-clockwise text-primary" :class="{ 'spin-animation': loadingSummary }"></i>
          <span class="d-none d-sm-inline">রিফ্রেশ</span>
        </button>

        <!-- Print Page Button -->
        <button
          type="button"
          class="btn btn-sm btn-white border shadow-sm d-inline-flex align-items-center gap-1.5 px-3 py-1.5 text-secondary"
          title="রিপোর্ট প্রিন্ট করুন"
          @click="printReport">
          <i class="bi bi-printer text-primary"></i>
          <span class="d-none d-sm-inline">প্রিন্ট</span>
        </button>
      </div>
    </div>

    <!-- Navigation Pills / Tabs (Standard Flat Layout) -->
    <ul class="nav nav-pills report-nav-pills gap-2 mb-3 flex-nowrap overflow-auto py-1" role="tablist">
      <li class="nav-item" role="presentation">
        <button
          type="button"
          class="nav-link text-nowrap d-flex align-items-center gap-2 py-2 px-3 small fw-medium"
          :class="{ active: activeTab === 'summary' }"
          @click="activeTab = 'summary'">
          <i class="bi bi-speedometer2"></i>
          <span>সার্বিক সামারি</span>
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          type="button"
          class="nav-link text-nowrap d-flex align-items-center gap-2 py-2 px-3 small fw-medium"
          :class="{ active: activeTab === 'stock' }"
          @click="activeTab = 'stock'">
          <i class="bi bi-box-seam"></i>
          <span>পণ্যভিত্তিক বর্তমান স্টক</span>
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          type="button"
          class="nav-link text-nowrap d-flex align-items-center gap-2 py-2 px-3 small fw-medium"
          :class="{ active: activeTab === 'statement' }"
          @click="activeTab = 'statement'">
          <i class="bi bi-journal-text"></i>
          <span>আর্থিক ও ক্যাশফ্লো স্টেটমেন্ট</span>
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          type="button"
          class="nav-link text-nowrap d-flex align-items-center gap-2 py-2 px-3 small fw-medium"
          :class="{ active: activeTab === 'profit_loss' }"
          @click="activeTab = 'profit_loss'">
          <i class="bi bi-graph-up-arrow"></i>
          <span>লাভ-ক্ষতি ও মার্জিন</span>
        </button>
      </li>
      <li class="nav-item" role="presentation">
        <button
          type="button"
          class="nav-link text-nowrap d-flex align-items-center gap-2 py-2 px-3 small fw-medium"
          :class="{ active: activeTab === 'parties' }"
          @click="activeTab = 'parties'">
          <i class="bi bi-people"></i>
          <span>দেনা-পাওনা খতিয়ান</span>
        </button>
      </li>
    </ul>

    <!-- Active Tab Content Area -->
    <div class="report-content-container">
      <!-- ১. সার্বিক সামারি ট্যাব -->
      <div v-show="activeTab === 'summary'">
        <div v-if="loadingSummary" class="text-center py-5">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">লোড হচ্ছে...</span>
          </div>
          <div class="text-muted small mt-2">রিপোর্ট ডাটা লোড হচ্ছে...</div>
        </div>
        <SummaryReport
          v-else
          :summary="summaryData"
          @switch-tab="handleSwitchTab"
          @view-stock="handleViewStock"
          @search-stock="handleSearchStock" />
      </div>

      <!-- ২. পণ্যভিত্তিক স্টক রিপোর্ট ট্যাব -->
      <div v-if="activeTab === 'stock'">
        <StockReport
          :initial-status="stockInitialStatus"
          :initial-search="stockInitialSearch" />
      </div>

      <!-- ৩. আর্থিক ও ক্যাশফ্লো স্টেটমেন্ট ট্যাব -->
      <div v-if="activeTab === 'statement'">
        <StatementReport
          :period="selectedPeriod"
          :start-date="customStartDate"
          :end-date="customEndDate" />
      </div>

      <!-- ৪. লাভ-ক্ষতি ও মার্জিন রিপোর্ট ট্যাব -->
      <div v-if="activeTab === 'profit_loss'">
        <ProfitLossReport
          :period="selectedPeriod"
          :start-date="customStartDate"
          :end-date="customEndDate" />
      </div>

      <!-- ৫. দেনা-পাওনা লেজার ট্যাব -->
      <div v-if="activeTab === 'parties'">
        <PartyLedgerReport />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import axios from "axios";
import SummaryReport from "./components/SummaryReport.vue";
import StockReport from "./components/StockReport.vue";
import StatementReport from "./components/StatementReport.vue";
import ProfitLossReport from "./components/ProfitLossReport.vue";
import PartyLedgerReport from "./components/PartyLedgerReport.vue";

const activeTab = ref<"summary" | "stock" | "statement" | "profit_loss" | "parties">("summary");
const selectedPeriod = ref("month"); // 'today' | 'week' | 'month' | 'year' | 'custom'
const customStartDate = ref("");
const customEndDate = ref("");

const stockInitialStatus = ref("all");
const stockInitialSearch = ref("");

function handleSwitchTab(tab: "summary" | "stock" | "statement" | "profit_loss" | "parties") {
  activeTab.value = tab;
}

function handleViewStock(status: "all" | "in_stock" | "low_stock" | "out_of_stock") {
  stockInitialStatus.value = status;
  stockInitialSearch.value = "";
  activeTab.value = "stock";
}

function handleSearchStock(query: string) {
  stockInitialStatus.value = "all";
  stockInitialSearch.value = query;
  activeTab.value = "stock";
}

const isDropdownOpen = ref(false);
const dropdownRef = ref<HTMLElement | null>(null);

const loadingSummary = ref(false);
const summaryData = ref<any>({});

const currentPeriodLabel = computed(() => {
  switch (selectedPeriod.value) {
    case "today":
      return "আজকের দিন";
    case "week":
      return "চলতি সপ্তাহ";
    case "month":
      return "চলতি মাস";
    case "year":
      return "চলতি বছর";
    case "custom":
      return "কাস্টম তারিখ";
    default:
      return "চলতি মাস";
  }
});

function selectPeriod(period: string) {
  selectedPeriod.value = period;
  isDropdownOpen.value = false;
  if (period !== "custom") {
    fetchSummary();
  }
}

function handleClickOutside(event: MouseEvent) {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target as Node)) {
    isDropdownOpen.value = false;
  }
}

async function fetchSummary() {
  loadingSummary.value = true;
  try {
    const params: any = { period: selectedPeriod.value };
    if (selectedPeriod.value === "custom") {
      if (customStartDate.value) params.startDate = customStartDate.value;
      if (customEndDate.value) params.endDate = customEndDate.value;
    }
    const res = await axios.get("/api/reports/summary", { params });
    summaryData.value = res.data?.data || {};
  } catch (error) {
    console.error("Failed to fetch summary:", error);
  } finally {
    loadingSummary.value = false;
  }
}

function printReport() {
  window.print();
}

onMounted(() => {
  fetchSummary();
  document.addEventListener("click", handleClickOutside);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleClickOutside);
});
</script>

<style scoped>
.reports-header-icon {
  width: 38px;
  height: 38px;
}
.period-dropdown-btn {
  border-radius: 8px;
  background-color: var(--bs-card-bg, #ffffff);
  color: var(--bs-body-color, #212529);
  transition: all 0.2s ease-in-out;
}
.period-dropdown-btn:hover {
  background-color: rgba(0, 0, 0, 0.05);
  border-color: #cbd5e1;
}
.period-floating-menu {
  min-width: 220px;
  border-radius: 10px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.2), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
  border: 1px solid rgba(0, 0, 0, 0.1);
  background-color: var(--bs-card-bg, #ffffff);
  z-index: 1050;
}
.period-floating-menu .dropdown-item {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--bs-body-color, #334155);
  border-radius: 6px;
  margin: 2px 6px;
  width: auto;
  transition: all 0.15s ease;
}
.period-floating-menu .dropdown-item:hover {
  background-color: rgba(0, 0, 0, 0.05);
}
.period-floating-menu .dropdown-item.active {
  background-color: rgba(13, 110, 253, 0.15);
  color: #0d6efd;
  font-weight: 600;
}
.rotate-180 {
  transform: rotate(180deg);
  transition: transform 0.2s ease;
}
.report-nav-pills .nav-link {
  color: #334155;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.42rem 0.85rem !important;
  font-size: 0.82rem !important;
  font-weight: 600 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  transition: all 0.2s ease-in-out;
}
.report-nav-pills .nav-link:hover {
  background-color: #f8fafc;
  border-color: #cbd5e1;
  color: #0f172a;
}
.report-nav-pills .nav-link.active {
  background-color: #0d6efd;
  border-color: #0d6efd;
  color: #ffffff !important;
  box-shadow: 0 3px 8px rgba(13, 110, 253, 0.25);
}

/* Dark Mode Overrides for Reports */
:global([data-bs-theme="dark"]) .period-floating-menu,
:global(.theme-dark) .period-floating-menu {
  background-color: #1e2025 !important;
  border-color: #2e323b !important;
}

:global([data-bs-theme="dark"]) .period-floating-menu .dropdown-item,
:global(.theme-dark) .period-floating-menu .dropdown-item {
  color: #e5e5e5 !important;
}

:global([data-bs-theme="dark"]) .period-floating-menu .dropdown-item:hover,
:global(.theme-dark) .period-floating-menu .dropdown-item:hover {
  background-color: #2a2c33 !important;
}

:global([data-bs-theme="dark"]) .report-nav-pills .nav-link,
:global(.theme-dark) .report-nav-pills .nav-link {
  background-color: #1e2028 !important;
  border-color: #333745 !important;
  color: #cbd5e1 !important;
}
:global([data-bs-theme="dark"]) .report-nav-pills .nav-link:hover,
:global(.theme-dark) .report-nav-pills .nav-link:hover {
  background-color: #272a36 !important;
  color: #f8fafc !important;
}

:global([data-bs-theme="dark"]) .report-nav-pills .nav-link.active,
:global(.theme-dark) .report-nav-pills .nav-link.active {
  background-color: #0d6efd !important;
  color: #ffffff !important;
}
.spin-animation {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
@media print {
  .period-dropdown-btn,
  .period-floating-menu,
  .report-nav-pills,
  .btn,
  input {
    display: none !important;
  }
}
</style>
