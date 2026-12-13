<template>
  <div class="purchases-page">
    <!-- Toast Notification -->
    <div
      v-if="toast.show"
      class="toast-container position-fixed top-0 end-0 p-3"
      style="z-index: 1080;">
      <div
        class="toast show align-items-center border-0 shadow-lg"
        :class="`text-bg-${toast.type}`"
        role="alert">
        <div class="d-flex">
          <div class="toast-body d-flex align-items-center gap-2 py-2">
            <i
              class="bi fs-5"
              :class="{
                'bi-check-circle-fill': toast.type === 'success',
                'bi-exclamation-triangle-fill': toast.type === 'warning',
                'bi-x-circle-fill': toast.type === 'danger',
                'bi-info-circle-fill': toast.type === 'info'
              }"></i>
            <span>{{ toast.message }}</span>
          </div>
          <button
            type="button"
            class="btn-close btn-close-white me-2 m-auto"
            aria-label="Close"
            @click="toast.show = false"></button>
        </div>
      </div>
    </div>

    <!-- Header Actions & Tabs -->
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
      <div class="d-flex align-items-center gap-2">
        <div class="purchase-header-icon bg-primary text-white rounded-circle p-2 d-flex align-items-center justify-content-center" style="width: 38px; height: 38px;">
          <i class="bi bi-cart-check fs-5"></i>
        </div>
        <div>
          <h5 class="m-0 fw-bold">ক্রয় ব্যবস্থাপনা</h5>
        </div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <button
          v-if="activeView === 'details' && selectedPurchase"
          type="button"
          class="btn btn-sm btn-outline-warning"
          @click="editPurchase(selectedPurchase)">
          <i class="bi bi-pencil-square me-1"></i>চালান এডিট
        </button>
        <button
          v-if="activeView === 'details'"
          type="button"
          class="btn btn-sm btn-outline-primary"
          @click="printChallan">
          <i class="bi bi-printer me-1"></i>প্রিন্ট চালান
        </button>
        <button
          v-if="activeView !== 'form'"
          type="button"
          class="btn btn-sm btn-primary"
          @click="openNewPurchaseForm">
          <i class="bi bi-cart-plus me-1"></i>নতুন ক্রয় চালান
        </button>
        <button
          v-if="activeView === 'form'"
          type="button"
          class="btn btn-sm btn-primary text-white shadow-sm d-inline-flex align-items-center gap-1.5 px-3"
          @click="switchView('list')">
          <i class="bi bi-card-list"></i>
          <span>ক্রয় তালিকা</span>
        </button>
      </div>
    </div>

    <!-- VIEW 1: নতুন ক্রয় চালান ফর্ম -->
    <div v-show="activeView === 'form'" class="card border shadow-sm mb-4 purchase-form-card">
      <div class="card-header bg-transparent border-bottom d-flex align-items-center justify-content-between py-2.5">
        <div class="d-flex align-items-center gap-2">
          <i :class="editingPurchaseId ? 'bi bi-pencil-square text-warning fs-5' : 'bi bi-file-earmark-plus text-primary fs-5'"></i>
          <h6 class="m-0 fw-bold">
            {{ editingPurchaseId ? `ক্রয় চালান সম্পাদন (চালান নং: ${form.challanNumber || '-'})` : 'নতুন ক্রয় চালান ফরম' }}
          </h6>
        </div>
        <div class="d-flex align-items-center gap-2">
          <span class="badge bg-light text-dark border">
            <i class="bi bi-calendar-check me-1 text-primary"></i>এন্ট্রি তারিখ: <strong>{{ todayFormatted }}</strong>
          </span>
          <button
            type="button"
            class="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1.5 py-1 px-3 shadow-sm fw-medium ms-2"
            @click="switchView('list')">
            <i class="bi bi-card-list"></i>
            <span>ক্রয় তালিকা</span>
          </button>
        </div>
      </div>

      <div class="card-body p-3">
        <form @submit.prevent="submitPurchase">
          <!-- সেকশন ১: চালানের সাধারণ তথ্য -->
          <div class="p-3 bg-light rounded border mb-3">
            <div class="d-flex align-items-center gap-2 mb-2">
              <span class="badge bg-primary rounded-pill">১</span>
              <h6 class="m-0 fw-semibold text-primary">চালানের প্রাথমিক তথ্য</h6>
            </div>
            <div class="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-5 g-2">
              <!-- ১. চালানের ধরন -->
              <div class="col">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block">
                  চালানের ধরন <span class="text-danger">*</span>
                </label>
                <Select
                  v-model="form.challanTypeId"
                  :options="challanTypesList"
                  placeholder="চালানের ধরন নির্বাচন করুন"
                  :searchable="true" />
              </div>

              <!-- ২. চালান নং -->
              <div class="col">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block">
                  চালান নং <span class="text-danger">*</span>
                </label>
                <input
                  v-model="form.challanNumber"
                  type="text"
                  class="form-control form-select-sm"
                  placeholder="যেমন: CH-2026-001"
                  required />
              </div>

              <!-- ৩. চালানের তারিখ -->
              <div class="col">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block">
                  চালানের তারিখ <span class="text-danger">*</span>
                </label>
                <input
                  v-model="form.challanDate"
                  type="date"
                  class="form-control form-select-sm"
                  required />
              </div>

              <!-- ৪. সরবরাহকারীর ধরন ড্রপডাউন (সুপারএডমিন সেটিংস হতে ড্রপ ডাউন) -->
              <div class="col">
                <div class="d-flex align-items-center justify-content-between mb-1">
                  <label class="form-label small fw-semibold mb-0 text-truncate">
                    সরবরাহকারীর ধরন <span class="text-danger">*</span>
                  </label>
                  <span
                    v-if="isBillOfEntry"
                    class="badge bg-secondary-subtle text-secondary border px-1 py-0 font-monospace"
                    style="font-size: 0.65rem;"
                    title="বিল অব এন্ট্রি চালানে সরবরাহকারী অটোমেটিক রপ্তানিকারক ও ফ্রিজ">
                    <i class="bi bi-lock-fill me-0.5"></i>লকড
                  </span>
                </div>
                <Select
                  v-model="vendorType"
                  :options="activeVendorTypes"
                  label="name"
                  :reduce="(vt: any) => vt.code || vt.name"
                  :disabled="isBillOfEntry"
                  placeholder="সরবরাহকারীর ধরন"
                  :searchable="true"
                  @change="onVendorTypeChange" />
              </div>

              <!-- ৫. প্রতিষ্ঠানের নাম ড্রপডাউন (নির্বাচিত ধরনের সাথে সম্পূর্ণ ডায়নামিক) -->
              <div class="col">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block">
                  {{ selectedVendorTypeName }} <span class="text-danger">*</span>
                </label>
                <Select
                  v-model="selectedPartnerId"
                  :options="filteredVendorsBySelectedType"
                  label="name"
                  :reduce="(v: any) => `${v.source}:${v.id}`"
                  :placeholder="`${selectedVendorTypeName} নির্বাচন করুন`"
                  :searchable="true"
                  @change="onPartnerChange">
                  <template #option="option">
                    <div class="d-flex flex-column py-0.5">
                      <span class="fw-semibold">{{ option.name }}</span>
                      <small v-if="option.address || option.phone" class="text-muted" style="font-size: 0.72rem;">
                        {{ [option.phone, option.address].filter(Boolean).join(' - ') }}
                      </small>
                    </div>
                  </template>
                </Select>
              </div>
            </div>
          </div>

          <!-- সেকশন ২: পণ্যের তথ্য ইনপুট কার্ড (মোবাইল ফ্রেন্ডলি সাধারণ ফিল্ড) -->
          <div class="p-3 bg-white rounded border mb-3 shadow-sm">
            <div class="d-flex align-items-center justify-content-between mb-2 pb-2 border-bottom flex-wrap gap-2">
              <div class="d-flex align-items-center gap-2">
                <span class="badge bg-primary rounded-pill">২</span>
                <h6 class="m-0 fw-semibold text-primary">
                  {{ editingIndex !== null ? 'পণ্য সংশোধন করুন' : 'পণ্য যোগ করুন' }}
                </h6>
                <span v-if="editingIndex !== null" class="badge bg-warning text-dark small">
                  #{{ toBengaliNumber(editingIndex + 1) }} নং পণ্য সম্পাদনাধীন
                </span>
              </div>

              <!-- ভ্যাট সহ / ভ্যাট ছাড়া ডায়নামিক রেডিও বাটন (সরাসরি ইনলাইন ও পারফেক্ট অ্যালাইনমেন্ট) -->
              <div class="d-flex align-items-center gap-3">
                <span class="small fw-semibold text-secondary d-inline-flex align-items-center">
                  <i class="bi bi-calculator text-primary me-1"></i>মূল্যের ধরন:
                </span>
                <label class="d-inline-flex align-items-center gap-1 small fw-semibold text-dark cursor-pointer m-0 user-select-none">
                  <input
                    id="vatModeExcl"
                    v-model="vatMode"
                    class="form-check-input m-0 cursor-pointer"
                    type="radio"
                    name="vatPricingMode"
                    value="excl" />
                  <span>ভ্যাট ছাড়া</span>
                </label>
                <label class="d-inline-flex align-items-center gap-1 small fw-semibold text-dark cursor-pointer m-0 user-select-none">
                  <input
                    id="vatModeIncl"
                    v-model="vatMode"
                    class="form-check-input m-0 cursor-pointer"
                    type="radio"
                    name="vatPricingMode"
                    value="incl" />
                  <span>ভ্যাট সহ</span>
                </label>
              </div>
            </div>

            <!-- পণ্যের ফিল্ড সারি: বিষয়বস্তু অনুযায়ী আনুপাতিক সাইজ সহ ১টি রো-তে বিন্যস্ত -->
            <div class="product-single-row d-flex align-items-end gap-1 flex-wrap flex-xl-nowrap pb-1">
              <!-- ১. পণ্যের নাম -->
              <div class="col-item-name">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="পণ্যের নাম">
                  পণ্যের নাম <span class="text-danger">*</span>
                </label>
                <Select
                  :key="`purchase-item-select-${editingIndex}-${currentItem.itemId || 'none'}`"
                  v-model="currentItem.itemId"
                  :options="itemsList"
                  value-key="id"
                  label="name"
                  placeholder="পণ্য নির্বাচন করুন"
                  :searchable="true"
                  :filter-by="filterItemOption"
                  @change="onCurrentItemSelect">
                  <template #selected-option="option">
                    <span class="text-truncate" :title="getItemDropdownDisplayName(option)">
                      {{ getItemDropdownDisplayName(option) }} <span v-if="option.size?.name || getSizeName(option.sizeId)" class="text-muted fw-normal">({{ option.size?.name || getSizeName(option.sizeId) }})</span>
                    </span>
                  </template>
                  <template #option="option">
                    <div class="d-flex flex-column py-0.5">
                      <div class="d-flex align-items-center justify-content-between gap-2">
                        <span class="fw-semibold text-truncate">{{ getItemDropdownSubCategoryAndType(option) }}</span>
                        <span v-if="option.size?.name || getSizeName(option.sizeId)" class="badge bg-light text-dark border px-1.5 py-0.5" style="font-size: 0.72rem;">
                          {{ option.size?.name || getSizeName(option.sizeId) }}
                        </span>
                      </div>
                      <small class="opacity-75 font-monospace mt-0.5" style="font-size: 0.75rem;">
                        {{ getItemDropdownBrandAndDesign(option) }}
                      </small>
                    </div>
                  </template>
                </Select>
              </div>

              <!-- ২. ব্র্যান্ড -->
              <div class="col-item-brand">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="ব্র্যান্ড">
                  ব্র্যান্ড <span class="text-danger">*</span>
                </label>
                <Select
                  v-model="currentItem.brandId"
                  :options="filteredBrandsList"
                  placeholder="ব্র্যান্ড *"
                  :searchable="true"
                  :disabled="!!currentItem.itemId"
                  @change="onCurrentItemBrandChange" />
              </div>

              <!-- ৩. সাইজ -->
              <div class="col-item-size">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="সাইজ">
                  সাইজ <span class="text-danger">*</span>
                </label>
                <Select
                  v-model="currentItem.sizeId"
                  :options="filteredSizesList"
                  placeholder="-"
                  :searchable="true"
                  @change="onCurrentItemSizeChange" />
              </div>

              <!-- ৪. কালার -->
              <div class="col-item-color">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="কালার">কালার <span class="text-danger">*</span></label>
                <Select
                  v-model="currentItem.colorId"
                  :options="colorsList"
                  placeholder="কালার বাছুন *"
                  :clearable="true"
                  :searchable="true"
                  @change="onCurrentItemColorChange">
                  <template #option="option">
                    <div class="d-flex align-items-center">
                      <span
                        class="d-inline-block rounded-circle border shadow-xs flex-shrink-0 me-2"
                        :style="{ backgroundColor: option.code || '#94a3b8', width: '13px', height: '13px' }"></span>
                      <span>{{ option.name }}</span>
                    </div>
                  </template>
                  <template #selected-option="option">
                    <div class="d-flex align-items-center text-truncate">
                      <span
                        class="d-inline-block rounded-circle border shadow-xs flex-shrink-0 me-2"
                        :style="{ backgroundColor: option.code || '#94a3b8', width: '11px', height: '11px' }"></span>
                      <span>{{ option.name }}</span>
                    </div>
                  </template>
                </Select>
              </div>

              <!-- ৫. পরিমাণ -->
              <div class="col-item-qty">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="পরিমাণ">
                  পরিমাণ <span class="text-danger">*</span>
                </label>
                <input
                  v-model.number="currentItem.quantity"
                  type="number"
                  min="1"
                  class="form-control form-control-sm fw-semibold px-1.5"
                  placeholder="0" />
              </div>

              <!-- ৬. একক -->
              <div class="col-item-unit">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="একক">
                  একক <span class="text-danger">*</span>
                </label>
                <Select
                  v-model="currentItem.unitId"
                  :options="filteredUnitsList"
                  placeholder="-"
                  :disabled="!!currentItem.itemId"
                  :searchable="true" />
              </div>

              <!-- ৭. একক মূল্য -->
              <div class="col-item-unit-price">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" :title="vatMode === 'incl' ? 'একক মূল্য (ভ্যাট সহ)' : 'একক মূল্য (ভ্যাট ছাড়া)'">
                  একক মূল্য ({{ vatMode === 'incl' ? 'ভ্যাট সহ' : 'ভ্যাট ছাড়া' }}) <span class="text-danger">*</span>
                </label>
                <input
                  v-model.number="currentItem.unitPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control form-control-sm fw-semibold px-1.5"
                  placeholder="0.00" />
              </div>

              <!-- ৮. MRP -->
              <div class="col-item-mrp">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="MRP / বিক্রয়মূল্য (৳)">
                  MRP (৳) <span class="text-danger">*</span>
                </label>
                <input
                  v-model.number="currentItem.sellingPrice"
                  type="number"
                  min="0"
                  step="0.01"
                  class="form-control form-control-sm fw-semibold px-1.5"
                  placeholder="0.00" />
              </div>

              <!-- ৯. ভ্যাট -->
              <div class="col-item-vat">
                <label class="form-label small fw-semibold mb-1 text-truncate d-block" title="ভ্যাট (%)">
                  ভ্যাট (%) <span class="text-danger">*</span>
                </label>
                <input
                  v-model.number="currentItem.vatRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  class="form-control form-control-sm px-1.5"
                  placeholder="0" />
              </div>

              <!-- ১২. অ্যাকশন বাটনদ্বয় (রিসেট ও যোগ) -->
              <div class="col-item-action">
                <div class="d-flex align-items-center gap-1">
                  <button
                    type="button"
                    class="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center flex-shrink-0"
                    style="height: 31px; width: 32px;"
                    title="রিসেট"
                    @click="resetCurrentItem">
                    <i class="bi bi-arrow-counterclockwise fs-6"></i>
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm btn-primary d-inline-flex align-items-center justify-content-center flex-shrink-0 shadow-sm"
                    style="height: 31px; width: 34px;"
                    :title="editingIndex !== null ? 'আপডেট করুন' : 'তালিকায় যোগ করুন'"
                    @click="addItemToList">
                    <i :class="editingIndex !== null ? 'bi bi-check-circle-fill' : 'bi bi-plus-circle-fill'" class="fs-5"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- সেকশন ৩: তিনটি কার্ড (১. পণ্যের সংক্ষিপ্ত বিবরণ, ২. খরচ ও সমন্বয়, ৩. চূড়ান্ত হিসাব) -->
          <div class="row g-3 mb-3">
            <!-- কার্ড ১: পণ্যের সংক্ষিপ্ত বিবরণ (টেম্পেরেরি জমা হবে, এডিট/ডিলেট করা যাবে) -->
            <div class="col-12 col-lg-6">
              <div class="card h-100 border shadow-sm">
                <div class="card-header bg-white border-bottom py-2 d-flex align-items-center justify-content-between">
                  <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-card-checklist text-primary fs-5"></i>
                    <h6 class="m-0 fw-bold">পণ্যের সংক্ষিপ্ত বিবরণ</h6>
                  </div>
                  <span class="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace">
                    {{ toBengaliNumber(form.items.length) }} টি পণ্য
                  </span>
                </div>
                <div class="card-body p-0 d-flex flex-column justify-content-between">
                  <!-- খালি থাকলে মেসেজ -->
                  <div v-if="form.items.length === 0" class="text-center text-muted p-4 my-auto">
                    <i class="bi bi-cart-x fs-1 d-block mb-2 text-secondary opacity-50"></i>
                    <span class="fw-semibold">এখনও কোনো পণ্য যোগ করা হয়নি</span>
                    <p class="small text-muted mb-0 mt-1">
                      উপরের ফর্মটি পূরণ করে <strong class="text-primary">"তালিকায় যুক্ত করুন"</strong> বোতামে ক্লিক করুন।
                    </p>
                  </div>

                  <!-- পণ্যের তালিকা টেবিল -->
                  <div v-else ref="itemsTableContainer" class="table-responsive flex-grow-1" style="max-height: 360px; overflow-y: auto;">
                    <table class="table table-sm table-hover align-middle mb-0" style="font-size: 0.83rem;">
                      <thead class="table-light sticky-top">
                        <tr class="text-nowrap text-secondary">
                          <th style="width: 30px;" class="text-center">#</th>
                          <th>পণ্যের বিবরণ</th>
                          <th class="text-end text-nowrap">দর | মোট মূল্য</th>
                          <th class="text-end text-nowrap" title="খরচ ও ডিসকাউন্ট সমন্বয় করে প্রতিটি আইটেমের প্রকৃত গড় একক ও মোট খরচ">প্রকৃত দর | মোট মূল্য</th>
                          <th style="width: 60px;" class="text-center">অ্যাকশন</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="(it, idx) in form.items"
                          :key="idx"
                          :class="{ 'table-warning': editingIndex === idx }">
                          <td class="text-center text-muted small">{{ toBengaliNumber(idx + 1) }}</td>
                          <td>
                            <div class="fw-semibold" :title="it.name">
                              {{ it.name }}
                            </div>
                            <div class="d-flex align-items-center gap-1.5 mt-0.5 flex-wrap" style="font-size: 0.82rem;">
                              <span class="fw-bold text-dark">
                                {{ getSizeName(it.sizeId) }}
                              </span>
                              <span class="text-secondary fw-bold px-1">|</span>
                              <span class="fw-bold text-dark">
                                {{ toBengaliNumber(it.quantity) }} {{ getUnitName(it.unitId) }}
                              </span>
                              <template v-if="getColorName(it.colorId) !== '-'">
                                <span class="text-secondary fw-bold px-1">|</span>
                                <span class="d-inline-flex align-items-center text-dark">
                                  <span
                                    v-if="getColor(it.colorId)?.code"
                                    class="d-inline-block rounded-circle border flex-shrink-0 me-1"
                                    :style="{
                                      backgroundColor: getColor(it.colorId).code,
                                      width: '10px',
                                      height: '10px'
                                    }"></span>
                                  <span>{{ getColorName(it.colorId) }}</span>
                                </span>
                              </template>
                            </div>
                          </td>
                          <td class="text-end text-nowrap">
                            <span class="text-secondary fw-semibold">
                              {{ toBengaliNumber(getItemUnitPrice(it)) }}
                            </span>
                            <span class="text-secondary fw-bold px-1">|</span>
                            <span class="fw-bold text-dark">
                              {{ toBengaliNumber(getItemTotalPrice(it)) }}
                            </span>
                          </td>
                          <td class="text-end text-nowrap" title="খরচ ও ডিসকাউন্ট সমন্বয়ের পর প্রকৃত গড় একক ও মোট খরচ">
                            <span class="text-primary fw-semibold">
                              {{ toBengaliNumber(getItemEffectiveCosts(it).unit) }}
                            </span>
                            <span class="text-secondary fw-bold px-1">|</span>
                            <span class="fw-bold text-primary">
                              {{ toBengaliNumber(getItemEffectiveCosts(it).total) }}
                            </span>
                          </td>
                          <td class="text-center text-nowrap">
                            <button
                              type="button"
                              class="btn btn-sm btn-link text-primary p-0 me-2"
                              title="সম্পাদনা করুন"
                              @click="editItem(idx)">
                              <i class="bi bi-pencil-square fs-6"></i>
                            </button>
                            <button
                              type="button"
                              class="btn btn-sm btn-link text-danger p-0"
                              title="তালিকা থেকে মুছুন"
                              @click="deleteItem(idx)">
                              <i class="bi bi-trash fs-6"></i>
                            </button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <!-- কার্ড ফুটার সামারি -->
                  <div class="card-footer bg-light py-2 px-3 border-top d-flex justify-content-between align-items-center">
                    <span class="small text-muted">
                      মোট আইটেম: <strong>{{ toBengaliNumber(form.items.length) }}</strong> টি |
                      পরিমাণ: <strong>{{ toBengaliNumber(totalQuantity) }}</strong>
                    </span>
                    <div class="d-flex align-items-center gap-3 small">
                      <strong class="text-primary">
                        মোট ক্রয় মূল্য: ৳ {{ toBengaliNumber(itemsSubtotal.toFixed(2)) }}
                      </strong>
                      <span class="text-muted">|</span>
                      <strong class="text-success">
                        প্রকৃত ক্রয়মূল্য: ৳ {{ toBengaliNumber(totalLandedCost.toFixed(2)) }}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- কার্ড ২: খরচ ও সমন্বয় -->
            <div class="col-12 col-lg-2">
              <div class="card h-100 border shadow-sm">
                <div class="card-header bg-white border-bottom py-2 d-flex align-items-center gap-2">
                  <i class="bi bi-sliders text-warning fs-5"></i>
                  <h6 class="m-0 fw-bold">খরচ ও সমন্বয়</h6>
                </div>
                <div class="card-body p-2 d-flex flex-column justify-content-between">
                  <div>
                    <!-- সার্ভিস চার্জ (বিক্রেতা প্রাপ্য) -->
                    <div class="mb-2">
                      <label class="form-label small fw-semibold mb-1">
                        সার্ভিস চার্জ (৳)
                      </label>
                      <input
                        v-model.number="form.serviceCharge"
                        type="number"
                        min="0"
                        step="0.01"
                        class="form-control form-control-sm"
                        placeholder="0.00" />
                    </div>

                    <!-- বিবিধ খরচ -->
                    <div class="mb-2">
                      <label class="form-label small fw-semibold mb-1">
                        বিবিধ খরচ (৳)
                      </label>
                      <input
                        v-model.number="form.otherExpenses"
                        type="number"
                        min="0"
                        step="0.01"
                        class="form-control form-control-sm"
                        placeholder="0.00" />
                    </div>

                    <!-- চালান ডিসকাউন্ট -->
                    <div class="mb-2">
                      <label class="form-label small fw-semibold mb-1">
                        চালান ডিসকাউন্ট (৳)
                      </label>
                      <input
                        v-model.number="form.discountAmount"
                        type="number"
                        min="0"
                        step="0.01"
                        class="form-control form-control-sm"
                        placeholder="0.00" />
                    </div>

                    <!-- মাধ্যম (সুপারএডমিন সেটিংস থেকে ড্রপডাউন) -->
                    <div class="mb-2">
                      <label class="form-label small fw-semibold mb-1">
                        মাধ্যম <span v-if="Number(form.paidAmount) > 0" class="text-danger">*</span>
                      </label>
                      <Select
                        v-model="form.paymentMethod"
                        :options="activePaymentMethods"
                        label="name"
                        :reduce="(pm: any) => pm.code || pm.name"
                        :disabled="!Number(form.paidAmount) || Number(form.paidAmount) <= 0"
                        :placeholder="!Number(form.paidAmount) || Number(form.paidAmount) <= 0 ? 'প্রযোজ্য নয় (বকেয়া)' : 'পেমেন্ট মাধ্যম নির্বাচন করুন'"
                        :searchable="true">
                        <template #selected-option="option">
                          <span>{{ formatPaymentMethodName(option) }}</span>
                        </template>
                        <template #option="option">
                          <span>{{ formatPaymentMethodName(option) }}</span>
                        </template>
                      </Select>
                    </div>

                    <!-- পরিশোধিত টাকা -->
                    <div class="mb-2">
                      <label class="form-label small fw-semibold mb-1 d-flex align-items-center justify-content-between">
                        <span>পরিশোধিত টাকা (৳) <span class="text-danger">*</span></span>
                      </label>
                      <div class="position-relative">
                        <input
                          v-model.number="form.paidAmount"
                          type="number"
                          min="0"
                          step="0.01"
                          class="form-control form-control-sm fw-semibold text-success pe-4"
                          placeholder="0.00"
                          required
                          @input="onPaidAmountInput" />
                        <button
                          type="button"
                          class="btn btn-link btn-sm p-1 text-primary border-0 text-decoration-none position-absolute top-50 end-0 translate-middle-y me-1"
                          title="পণ্যের মোট চালান মূল্য অটো বসান (সিংক)"
                          @click="syncFullPaidAmount">
                          <i class="bi bi-arrow-repeat fs-6"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- কার্ড ৩: চূড়ান্ত হিসাব -->
            <div class="col-12 col-lg-4">
              <div class="card h-100 border shadow-sm">
                <div class="card-header bg-white border-bottom py-2 d-flex align-items-center justify-content-between">
                  <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-calculator text-success fs-5"></i>
                    <h6 class="m-0 fw-bold">চূড়ান্ত হিসাব</h6>
                  </div>
                  <span class="badge bg-success-subtle text-success border">অটো হিসাব</span>
                </div>
                <div class="card-body p-3 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                      <span class="text-muted small">পণ্যের উপমোট মূল্য:</span>
                      <strong class="text-dark">৳ {{ toBengaliNumber(itemsSubtotal.toFixed(2)) }}</strong>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                      <span class="text-muted small">মোট পণ্যের পরিমাণ:</span>
                      <span class="fw-semibold text-dark">{{ toBengaliNumber(totalQuantity) }} টি</span>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-1 border-bottom">
                      <span class="text-muted small">(-) চালান ডিসকাউন্ট / ছাড়:</span>
                      <span class="text-success fw-semibold">- ৳ {{ toBengaliNumber((form.discountAmount || 0).toFixed(2)) }}</span>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-2 border-bottom bg-light px-2 rounded mt-2">
                      <span class="fw-bold text-dark">সরবরাহকারী চালান বিল:</span>
                      <span class="fw-bold fs-5 text-primary">৳ {{ toBengaliNumber(finalTotalAmount.toFixed(2)) }}</span>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-1 mt-2">
                      <span class="text-muted small">পরিশোধিত টাকা:</span>
                      <span class="text-success fw-bold">৳ {{ toBengaliNumber((form.paidAmount || 0).toFixed(2)) }}</span>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-1 border-bottom pb-2">
                      <span class="text-muted small">সরবরাহকারী বকেয়া (Due):</span>
                      <span
                        class="fw-bold"
                        :class="dueAmount > 0 ? 'text-danger' : 'text-muted'">
                        ৳ {{ toBengaliNumber(dueAmount.toFixed(2)) }}
                      </span>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-1 text-muted mt-2 small">
                      <span>(+) নিজস্ব বিবিধ খরচ (ক্রেতা বহনকৃত):</span>
                      <span class="text-dark fw-semibold">+ ৳ {{ toBengaliNumber((form.otherExpenses || 0).toFixed(2)) }}</span>
                    </div>

                    <div class="d-flex justify-content-between align-items-center py-1 text-muted small">
                      <span>মোট ইনভেন্টরি ব্যয় (খরচসহ):</span>
                      <span class="text-dark fw-bold">৳ {{ toBengaliNumber(totalLandedCost.toFixed(2)) }}</span>
                    </div>
                  </div>

                  <!-- ফর্ম একশন বাটনদ্বয় -->
                  <div class="d-flex justify-content-end gap-2 mt-3 pt-2 border-top">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-secondary"
                      @click="resetForm">
                      <i class="bi bi-arrow-counterclockwise me-1"></i>রিসেট
                    </button>
                    <button
                      type="submit"
                      class="btn btn-sm btn-primary px-4 fw-semibold shadow-sm"
                      :disabled="submitting || form.items.length === 0">
                      <span v-if="submitting" class="spinner-border spinner-border-sm me-1"></span>
                      <i v-else :class="editingPurchaseId ? 'bi bi-check2-square me-1' : 'bi bi-check2-circle me-1'"></i>
                      {{ editingPurchaseId ? 'ক্রয় চালান আপডেট করুন' : 'ক্রয় চালান সংরক্ষণ করুন' }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- VIEW 2: পূর্ববর্তী ক্রয় চালানের তালিকা -->
    <div v-show="activeView === 'list'" class="card border shadow-sm">
      <div class="card-header bg-transparent border-bottom d-flex align-items-center justify-content-between py-2 flex-wrap gap-2">
        <div class="d-flex align-items-center gap-2">
          <i class="bi bi-receipt text-primary fs-5"></i>
          <h6 class="m-0 fw-bold">ক্রয় তালিকা</h6>
          <span class="badge bg-primary-subtle text-primary border border-primary-subtle small">
            {{ toBengaliNumber(filteredPurchases.length) }} টি রেকর্ড
          </span>
        </div>
        <div class="d-flex align-items-center gap-2 flex-wrap">
          <!-- ১. ব্র্যান্ড ফিল্টার -->
          <div style="min-width: 130px;">
            <select v-model="filterBrandId" class="form-select form-select-sm search-input-unified">
              <option value="all">সকল ব্র্যান্ড</option>
              <option v-for="b in brandsList" :key="b.id" :value="b.id">
                {{ b.name }}
              </option>
            </select>
          </div>

          <!-- ২. সাপ্লায়ার / প্রস্তুতকারী ফিল্টার -->
          <div style="min-width: 170px;">
            <select v-model="filterVendorId" class="form-select form-select-sm search-input-unified">
              <option value="all">সকল সাপ্লায়ার / প্রস্তুতকারী</option>
              <optgroup v-if="suppliersList.length > 0" label="সাপ্লায়ার">
                <option v-for="s in suppliersList" :key="'sup:' + s.id" :value="'sup:' + s.id">
                  {{ s.name }}
                </option>
              </optgroup>
              <optgroup v-if="manufacturersList.length > 0" label="প্রস্তুতকারী">
                <option v-for="m in manufacturersList" :key="'mfg:' + m.id" :value="'mfg:' + m.id">
                  {{ m.name }}
                </option>
              </optgroup>
            </select>
          </div>

          <!-- ৩. তারিখ ফিল্টার (হতে - পর্যন্ত) -->
          <div class="d-flex align-items-center gap-1">
            <input
              v-model="filterStartDate"
              type="date"
              class="form-control form-control-sm"
              title="শুরুর তারিখ"
              style="width: 130px;" />
            <span class="text-muted small">-</span>
            <input
              v-model="filterEndDate"
              type="date"
              class="form-control form-control-sm"
              title="শেষের তারিখ"
              style="width: 130px;" />
          </div>

          <!-- ৪. সার্চ বক্স -->
          <div class="position-relative" style="min-width: 180px;">
            <input
              v-model.trim="searchQuery"
              type="text"
              class="form-control form-control-sm ps-4 search-input-unified"
              placeholder="চালান নং বা বিবরণ খুঁজুন..." />
            <i class="bi bi-search position-absolute top-50 start-0 translate-middle-y ms-2 text-muted small pe-none"></i>
            <button
              v-if="searchQuery"
              type="button"
              class="btn btn-sm btn-link position-absolute top-50 end-0 translate-middle-y text-muted p-0 me-2"
              @click="searchQuery = ''">
              <i class="bi bi-x"></i>
            </button>
          </div>

          <!-- ৫. ফিল্টার রিসেট / রিফ্রেশ বাটন -->
          <button
            type="button"
            class="btn btn-sm btn-secondary d-inline-flex align-items-center justify-content-center shadow-sm filter-reset-btn"
            title="সকল ফিল্টার রিসেট করুন"
            @click="resetPurchaseFilters">
            <i class="bi bi-arrow-counterclockwise" :class="{ 'spin-icon': loadingPurchases }"></i>
          </button>
        </div>
      </div>

      <div class="card-body p-0">
        <div class="table-responsive purchases-list-table-responsive">
          <table class="table table-hover align-middle mb-0 text-nowrap purchases-list-table">
            <thead class="table-light">
              <tr class="small">
                <th style="width: 40px;" class="text-center">#</th>
                <th>চালানের ধরন</th>
                <th>চালান নং</th>
                <th>চালান তারিখ</th>
                <th>সাপ্লায়ার / প্রস্তুতকারী</th>
                <th>ব্র্যান্ড</th>
                <th class="text-center">পণ্যের সংখ্যা</th>
                <th class="text-end">মোট ক্রয়মূল্য (৳)</th>
                <th class="text-end">সার্ভিস চার্জ</th>
                <th class="text-end">পরিশোধিত</th>
                <th class="text-end">বকেয়া</th>
                <th class="text-center" style="width: 60px;">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody class="small">
              <tr v-if="loadingPurchases">
                <td colspan="12" class="text-center py-4 text-muted">
                  <div class="spinner-border spinner-border-sm text-primary me-2"></div>
                  ক্রয় চালান তালিকা লোড হচ্ছে...
                </td>
              </tr>
              <tr v-else-if="filteredPurchases.length === 0">
                <td colspan="12" class="text-center py-4 text-muted">
                  <i class="bi bi-inbox fs-4 d-block mb-1"></i>
                  কোনো ক্রয় চালানের তথ্য পাওয়া যায়নি
                </td>
              </tr>
              <tr
                v-for="(p, index) in filteredPurchases"
                :key="p.id"
                class="purchase-table-row"
                :class="{ 'table-primary': openActionMenuId === p.id }"
                style="cursor: pointer;"
                title="অ্যাকশন মেনু দেখতে ক্লিক করুন"
                @click="toggleActionMenu(p.id, $event)">
                <td class="text-center text-muted">{{ toBengaliNumber(index + 1) }}</td>
                <td>
                  {{ p.challanType?.name || 'সাধারণ চালান' }}
                </td>
                <td class="fw-semibold text-primary">{{ p.challanNumber || '-' }}</td>
                <td class="text-muted">{{ formatDate(p.challanDate) }}</td>
                <td>
                  <div class="d-flex align-items-center gap-1">
                    <i
                      class="bi"
                      :class="p.supplier ? 'bi-shop text-primary' : 'bi-buildings text-warning'"></i>
                    <span class="fw-medium">
                      {{ p.supplier?.name || p.manufacturer?.name || '-' }}
                    </span>
                  </div>
                </td>
                <td>
                  {{ getPurchaseBrandNames(p) }}
                </td>
                <td class="text-center">
                  {{ toBengaliNumber(p.items?.length || 0) }} টি
                </td>
                <td class="text-end fw-semibold text-dark">
                  ৳ {{ toBengaliNumber(Number(p.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })) }}
                </td>
                <td class="text-end">
                  ৳ {{ toBengaliNumber(Number(p.serviceCharge || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })) }}
                </td>
                <td class="text-end text-success fw-semibold">
                  ৳ {{ toBengaliNumber(Number(p.paidAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })) }}
                </td>
                <td class="text-end">
                  <span
                    class="fw-semibold"
                    :class="Number(p.dueAmount || 0) > 0 ? 'text-danger' : 'text-muted'">
                    ৳ {{ toBengaliNumber(Number(p.dueAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })) }}
                  </span>
                </td>
                <td class="text-center position-relative" @click.stop>
                  <div class="dropdown d-inline-block">
                    <button
                      type="button"
                      class="btn btn-sm btn-outline-secondary py-0 px-2"
                      title="অ্যাকশন মেনু"
                      @click.stop="toggleActionMenu(p.id)">
                      <i class="bi bi-three-dots"></i>
                    </button>
                    <ul
                      v-if="openActionMenuId === p.id"
                      class="dropdown-menu dropdown-menu-end show shadow-sm py-1 border position-absolute"
                      style="min-width: 140px; z-index: 1050; right: 4px; top: 100%;">
                      <li>
                        <button
                          type="button"
                          class="dropdown-item py-1.5 px-3 small d-flex align-items-center gap-2"
                          @click.stop="openDetailsModal(p); openActionMenuId = null">
                          <i class="bi bi-eye text-primary"></i>
                          <span>বিস্তারিত</span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          class="dropdown-item py-1.5 px-3 small d-flex align-items-center gap-2"
                          @click.stop="openAttachmentModal(p); openActionMenuId = null">
                          <i class="bi bi-images text-info"></i>
                          <span>ছবি যুক্ত / পরিবর্তন</span>
                        </button>
                      </li>
                      <li>
                        <button
                          type="button"
                          class="dropdown-item py-1.5 px-3 small d-flex align-items-center gap-2"
                          @click.stop="editPurchase(p); openActionMenuId = null">
                          <i class="bi bi-pencil-square text-warning"></i>
                          <span>এডিট</span>
                        </button>
                      </li>
                      <li><hr class="dropdown-divider my-1"></li>
                      <li>
                        <button
                          type="button"
                          class="dropdown-item py-1.5 px-3 small d-flex align-items-center gap-2 text-danger"
                          @click.stop="confirmDeletePurchase(p); openActionMenuId = null">
                          <i class="bi bi-trash"></i>
                          <span>মুছে ফেলুন</span>
                        </button>
                      </li>
                    </ul>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- VIEW 3: চালানের বিস্তারিত ও পণ্যের বারকোড লিস্ট (পপ আপ ছাড়া সরাসরি ফুল পেইজ ভিউ) -->
    <div v-show="activeView === 'details' && selectedPurchase" class="card border shadow-sm mb-4">
      <div class="card-header bg-white border-bottom py-2.5 d-flex align-items-center justify-content-between flex-wrap gap-2">
        <div class="d-flex align-items-center gap-2">
          <i class="bi bi-receipt-cutoff text-primary fs-5"></i>
          <h6 class="m-0 fw-bold">
            চালানের বিস্তারিত ও পণ্যের বারকোড লিস্ট (চালান নং: {{ selectedPurchase?.challanNumber || '-' }})
          </h6>
        </div>
      </div>

      <div class="card-body p-3">
        <!-- চালান তথ্য সামারি হেডার -->
        <div class="row g-2 mb-3 bg-light p-2.5 rounded border small">
          <div class="col-6 col-md-3">
            <span class="text-muted d-block">চালানের ধরন:</span>
            <strong>{{ selectedPurchase?.challanType?.name || 'সাধারণ চালান' }}</strong>
          </div>
          <div class="col-6 col-md-3">
            <span class="text-muted d-block">সাপ্লায়ার / প্রস্তুতকারী:</span>
            <strong>{{ selectedPurchase?.supplier?.name || selectedPurchase?.manufacturer?.name || '-' }}</strong>
          </div>
          <div class="col-6 col-md-3">
            <span class="text-muted d-block">চালান তারিখ:</span>
            <strong>{{ formatDate(selectedPurchase?.challanDate) }}</strong>
          </div>
          <div class="col-6 col-md-3">
            <span class="text-muted d-block">ব্র্যান্ড:</span>
            <strong>{{ getPurchaseBrandNames(selectedPurchase) }}</strong>
          </div>

          <div class="col-6 col-md-3 mt-2">
            <span class="text-muted d-block">পণ্যের মূল মূল্য (Subtotal):</span>
            <strong>৳ {{ toBengaliNumber(Number(selectedPurchase?.itemsAmount || 0).toFixed(2)) }}</strong>
          </div>
          <div class="col-6 col-md-3 mt-2">
            <span class="text-muted d-block">অন্যান্য খরচ / ডিসকাউন্ট:</span>
            <span>+৳ {{ toBengaliNumber(Number(selectedPurchase?.otherExpenses || 0).toFixed(2)) }} / -৳ {{ toBengaliNumber(Number(selectedPurchase?.discountAmount || 0).toFixed(2)) }}</span>
          </div>
          <div class="col-6 col-md-3 mt-2">
            <span class="text-muted d-block">সর্বমোট ক্রয়মূল্য:</span>
            <strong class="text-primary fs-6">৳ {{ toBengaliNumber(Number(selectedPurchase?.totalAmount || 0).toFixed(2)) }}</strong>
          </div>
          <div class="col-6 col-md-3 mt-2">
            <span class="text-muted d-block">পরিশোধিত / বকেয়া:</span>
            <span class="text-success fw-bold">৳ {{ toBengaliNumber(Number(selectedPurchase?.paidAmount || 0).toFixed(2)) }}</span> /
            <span class="text-danger fw-bold">৳ {{ toBengaliNumber(Number(selectedPurchase?.dueAmount || 0).toFixed(2)) }}</span>
          </div>

          <div v-if="selectedPurchase?.documentUrl" class="col-12 mt-2 pt-2 border-top d-flex align-items-center justify-content-between flex-wrap gap-2">
            <span class="text-muted d-flex align-items-center gap-1.5 small">
              <i class="bi bi-paperclip text-primary fs-6"></i>
              <strong>সংযুক্ত চালান / ভাউচার কপি:</strong>
            </span>
            <div class="d-flex align-items-center gap-2">
              <img
                :src="resolveImageUrl(selectedPurchase.documentUrl)"
                alt="Challan Doc"
                class="rounded border cursor-pointer"
                style="width: 32px; height: 32px; object-fit: cover;"
                @click="previewFullImage(selectedPurchase.documentUrl)" />
              <button
                type="button"
                class="btn btn-xs btn-outline-primary d-inline-flex align-items-center gap-1"
                @click="previewFullImage(selectedPurchase.documentUrl)">
                <i class="bi bi-eye"></i>
                <span>চালান কপি দেখুন</span>
              </button>
            </div>
          </div>
        </div>

        <!-- পণ্যের তালিকা ও স্মার্ট বারকোড -->
        <h6 class="fw-bold mb-2 text-dark d-flex align-items-center justify-content-between">
          <span>
            <i class="bi bi-upc-scan text-primary me-1"></i>
            পণ্যসমূহ ও স্মার্ট বারকোড
          </span>
          <span class="badge bg-secondary small">
            মোট আইটেম {{ toBengaliNumber(sortedSelectedPurchaseItems.length) }} টি
          </span>
        </h6>

        <div class="table-responsive">
          <table class="table table-sm table-bordered align-middle mb-0">
            <thead class="table-light small text-nowrap">
              <tr>
                <th class="text-center" style="width: 35px;">#</th>
                <th>বারকোড</th>
                <th>পণ্যের নাম</th>
                <th>ব্র্যান্ড</th>
                <th>সাইজ / কালার</th>
                <th class="text-center">পরিমাণ</th>
                <th class="text-end">ভ্যাট ছাড়া একক (৳)</th>
                <th class="text-center">ভ্যাট (%)</th>
                <th class="text-end bg-primary-subtle text-primary fw-bold">প্রকৃত ক্রয়দর (৳)</th>
                <th class="text-end text-success fw-bold">MRP (৳)</th>
                <th class="text-end">লাইন মোট (৳)</th>
              </tr>
            </thead>
            <tbody class="small">
              <tr v-for="(it, i) in sortedSelectedPurchaseItems" :key="it.id || i">
                <td class="text-center text-muted">{{ toBengaliNumber(Number(i) + 1) }}</td>
                <!-- ১. বারকোডে আইকন/ব্যাজ ছাড়া রেগুলার ফন্ট -->
                <td>
                  <span class="text-dark">{{ it.code || '-' }}</span>
                </td>
                <!-- ২. পণ্যের নামে ক্যাটাগরি ছাড়া শুধু পণ্যের নাম -->
                <td>
                  <span class="fw-semibold text-dark">{{ it.name }}</span>
                </td>
                <!-- ৩. ব্র্যান্ড কলাম (নামের পরে) -->
                <td>
                  <span class="text-dark">{{ getItemBrandName(it) }}</span>
                </td>
                <!-- ৪. সাইজ/কালার কোনো ব্যাজ ছাড়া নরমাল ফন্টে -->
                <td>
                  <span>{{ it.size?.name || '-' }}</span>
                  <span v-if="it.color?.name" class="text-muted ms-1">/ {{ it.color.name }}</span>
                </td>
                <td class="text-center fw-bold">{{ toBengaliNumber(it.quantity) }} {{ it.unit?.name || '' }}</td>
                <!-- ৪. ভ্যাট ছাড়া একক মূল্য -->
                <td class="text-end">৳ {{ toBengaliNumber(getItemUnitPriceExclVat(it).toFixed(2)) }}</td>
                <td class="text-center">{{ toBengaliNumber(Number(it.vatRate || 0)) }}%</td>
                <td class="text-end bg-primary-subtle text-primary fw-bold">
                  ৳ {{ toBengaliNumber(Number(it.unitCost || 0).toFixed(2)) }}
                </td>
                <td class="text-end text-success fw-bold">
                  ৳ {{ toBengaliNumber(Number(it.sellingPrice || 0).toFixed(2)) }}
                </td>
                <td class="text-end fw-bold">৳ {{ toBengaliNumber(Number(it.totalPrice || 0).toFixed(2)) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>

    <!-- ==================================================== -->
    <!-- ছবি ও ডকুমেন্টস সংযুক্তি মোডাল (Attachment Modal) -->
    <!-- ==================================================== -->
    <div
      v-if="showAttachmentModal && selectedAttachmentPurchase"
      class="modal fade show d-block"
      style="background: rgba(0, 0, 0, 0.55); z-index: 1060;"
      tabindex="-1">
      <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content border-0 shadow-lg">
          <!-- Modal Header -->
          <div class="modal-header border-bottom py-2.5 px-3">
            <div class="d-flex align-items-center gap-2">
              <div class="bg-primary-subtle text-primary rounded-circle p-2 d-flex align-items-center justify-content-center" style="width: 36px; height: 36px;">
                <i class="bi bi-images fs-5"></i>
              </div>
              <div>
                <h6 class="modal-title fw-bold mb-0">
                  চালানের ছবি ও ডকুমেন্টস সংযুক্তি
                </h6>
                <small class="text-muted">
                  চালান নং: <strong>#{{ selectedAttachmentPurchase.challanNumber || selectedAttachmentPurchase.id }}</strong>
                  <span class="mx-1">|</span>
                  সাপ্লায়ার: {{ selectedAttachmentPurchase.supplier?.name || selectedAttachmentPurchase.manufacturer?.name || '-' }}
                </small>
              </div>
            </div>
            <button
              type="button"
              class="btn-close"
              aria-label="Close"
              @click="closeAttachmentModal"></button>
          </div>

          <!-- Modal Body -->
          <div class="modal-body p-3">
            <!-- Superadmin Policy Indicator Banner -->
            <div class="d-flex align-items-center justify-content-between p-2 mb-3 bg-light border rounded small">
              <span class="text-muted">
                <i class="bi bi-shield-check text-primary me-1"></i>
                সুপারএডমিন নির্ধারিত মোড:
                <strong class="text-dark">
                  {{
                    mediaUploadMode === 'direct_upload'
                      ? 'শুধুমাত্র সরাসরি ফাইল আপলোড'
                      : mediaUploadMode === 'google_drive'
                        ? 'শুধুমাত্র গুগল ড্রাইভ ও ওয়েব লিঙ্ক'
                        : 'উভয় পদ্ধতি (হাইব্রিড - ফাইল আপলোড ও গুগল ড্রাইভ)'
                  }}
                </strong>
              </span>
              <span v-if="mediaUploadMode !== 'google_drive'" class="badge bg-secondary-subtle text-secondary border">
                সর্বোচ্চ: {{ mediaMaxSizeMb }}MB
              </span>
            </div>

            <!-- ১. চালান কপি / মেমো রসিদের ছবি -->
            <div class="card border mb-3 shadow-none">
              <div class="card-header bg-transparent border-bottom py-2 d-flex align-items-center justify-content-between">
                <span class="fw-bold small d-flex align-items-center gap-1.5">
                  <i class="bi bi-file-earmark-medical text-primary"></i>
                  ১. চালান / বিল ভাউচার কপি (অডিট ও ভেরিফিকেশনের জন্য)
                </span>
                <span v-if="attachmentDocumentUrl" class="badge bg-success-subtle text-success border border-success-subtle small">
                  <i class="bi bi-check2 me-1"></i>সংযুক্ত রয়েছে
                </span>
                <span v-else class="text-muted small">ঐচ্ছিক</span>
              </div>
              <div class="card-body p-3">
                <div class="row g-3 align-items-center">
                  <!-- Inputs Col -->
                  <div class="col-12 col-md-8">
                    <!-- If superadmin setting allows BOTH: provide tab switcher -->
                    <div v-if="mediaUploadMode === 'both'" class="mb-2.5 d-flex align-items-center justify-content-between flex-wrap gap-2">
                      <div class="btn-group btn-group-sm p-0.5 rounded border" style="background-color: var(--bs-tertiary-bg, #f8f9fa);">
                        <button
                          type="button"
                          class="btn btn-xs fw-semibold px-2.5 py-1 rounded"
                          :class="attachmentDocTab === 'file' ? 'btn-primary text-white shadow-sm' : 'btn-link text-muted text-decoration-none'"
                          @click="attachmentDocTab = 'file'">
                          <i class="bi bi-cloud-arrow-up-fill me-1"></i>সরাসরি ফাইল আপলোড
                        </button>
                        <button
                          type="button"
                          class="btn btn-xs fw-semibold px-2.5 py-1 rounded"
                          :class="attachmentDocTab === 'link' ? 'btn-primary text-white shadow-sm' : 'btn-link text-muted text-decoration-none'"
                          @click="attachmentDocTab = 'link'">
                          <i class="bi bi-link-45deg me-1"></i>গুগল ড্রাইভ লিংক
                        </button>
                      </div>
                      <small v-if="attachmentDocTab === 'link' && isGoogleDriveLink(attachmentDocumentUrl)" class="text-success fw-bold">
                        <i class="bi bi-check-circle-fill me-1"></i>গুগল ড্রাইভ লিংক সক্রিয়
                      </small>
                    </div>

                    <!-- Direct File Upload Block (when active) -->
                    <div v-if="mediaUploadMode === 'direct_upload' || (mediaUploadMode === 'both' && attachmentDocTab === 'file')" class="py-1">
                      <label class="form-label small fw-semibold mb-1 d-block">ডিভাইস থেকে ফাইল নির্বাচন করুন:</label>
                      <div class="d-flex align-items-center flex-wrap gap-2">
                        <label class="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-2 cursor-pointer shadow-sm mb-0">
                          <span v-if="uploadingDoc" class="spinner-border spinner-border-sm" role="status"></span>
                          <i v-else class="bi bi-cloud-arrow-up-fill"></i>
                          <span>{{ attachmentDocumentUrl ? 'নতুন ফাইল নির্বাচন করুন' : 'ডিভাইস থেকে ছবি নির্বাচন করুন' }}</span>
                          <input type="file" accept="image/*" class="d-none" :disabled="uploadingDoc" @change="handleFileUpload($event, 'document')" />
                        </label>
                        <span v-if="attachmentDocumentUrl && !isGoogleDriveLink(attachmentDocumentUrl)" class="badge bg-success-subtle text-success border px-2 py-1.5 font-monospace">
                          <i class="bi bi-check-circle-fill me-1"></i>ফাইল সংরক্ষিত আছে
                        </span>
                      </div>
                      <small class="text-muted d-block mt-1">সর্বোচ্চ {{ mediaMaxSizeMb }}MB সাইজের JPG, PNG বা WEBP ছবি নির্বাচন করুন।</small>
                    </div>

                    <!-- Google Drive / Web Link Block (when active) -->
                    <div v-if="mediaUploadMode === 'google_drive' || (mediaUploadMode === 'both' && attachmentDocTab === 'link')" class="py-1">
                      <label class="form-label small fw-semibold mb-1 d-flex justify-content-between">
                        <span>গুগল ড্রাইভ বা ইমেজ লিংক:</span>
                        <small v-if="isGoogleDriveLink(attachmentDocumentUrl)" class="text-success fw-bold">
                          <i class="bi bi-google me-1"></i>গুগল ড্রাইভ লিংক সক্রিয়
                        </small>
                      </label>
                      <div class="input-group input-group-sm">
                        <span class="input-group-text bg-light text-muted">
                          <i class="bi bi-link-45deg fs-6"></i>
                        </span>
                        <input
                          v-model.trim="attachmentDocumentUrl"
                          type="text"
                          class="form-control form-control-sm font-monospace"
                          placeholder="https://drive.google.com/file/d/... অথবা ইমেজ লিংক পেস্ট করুন" />
                        <button
                          v-if="attachmentDocumentUrl"
                          type="button"
                          class="btn btn-outline-secondary"
                          title="মুছুন"
                          @click="attachmentDocumentUrl = ''">
                          <i class="bi bi-x-lg"></i>
                        </button>
                      </div>
                      <small class="text-muted d-block mt-1">গুগল ড্রাইভের শেয়ার লিংক পেস্ট করলে সিস্টেম স্বয়ংক্রিয়ভাবে সরাসরি প্রিভিউ দেখাবে।</small>
                    </div>
                  </div>

                  <!-- Preview Col -->
                  <div class="col-12 col-md-4 text-center">
                    <div
                      class="border rounded p-1 bg-light d-flex align-items-center justify-content-center mx-auto position-relative"
                      style="width: 130px; height: 130px; overflow: hidden;">
                      <template v-if="attachmentDocumentUrl">
                        <img
                          :src="resolveImageUrl(attachmentDocumentUrl)"
                          alt="Challan Copy"
                          class="w-100 h-100 object-fit-cover rounded cursor-pointer"
                          @click="previewFullImage(attachmentDocumentUrl)" />
                        <button
                          type="button"
                          class="btn btn-danger btn-xs position-absolute top-0 end-0 m-1 rounded-circle p-1"
                          style="line-height: 1;"
                          title="ছবি মুছুন"
                          @click="attachmentDocumentUrl = ''">
                          <i class="bi bi-trash" style="font-size: 11px;"></i>
                        </button>
                      </template>
                      <div v-else class="text-muted small p-2">
                        <i class="bi bi-card-image fs-1 d-block text-secondary opacity-50"></i>
                        <span>কপি নেই</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ২. চালানের অন্তর্গত পণ্যসমূহের ছবি -->
            <div class="card border shadow-none">
              <div class="card-header bg-transparent border-bottom py-2 d-flex align-items-center justify-content-between">
                <span class="fw-bold small d-flex align-items-center gap-1.5">
                  <i class="bi bi-box-seam text-primary"></i>
                  ২. এই চালানের পণ্যগুলোর ছবি (POS ও ক্যাটালগে প্রদর্শিত হবে)
                </span>
                <span class="badge bg-secondary-subtle text-secondary border small">
                  {{ attachmentItems.length }} টি পণ্য
                </span>
              </div>
              <div class="card-body p-0">
                <div class="table-responsive" style="max-height: 280px; overflow-y: auto;">
                  <table class="table table-hover align-middle mb-0 small">
                    <thead class="bg-light text-muted sticky-top">
                      <tr>
                        <th style="width: 60px;" class="text-center">ছবি</th>
                        <th style="min-width: 140px;">পণ্যের নাম</th>
                        <th style="width: 100px;">ব্র্যান্ড/সাইজ</th>
                        <th style="min-width: 260px;">
                          {{ mediaUploadMode === 'google_drive' ? 'গুগল ড্রাইভ লিংক' : (mediaUploadMode === 'direct_upload' ? 'ছবি আপলোড' : 'ছবি আপলোড / ড্রাইভ লিংক') }}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="(it, idx) in attachmentItems" :key="idx">
                        <!-- Thumbnail -->
                        <td class="text-center">
                          <div
                            class="border rounded bg-light d-flex align-items-center justify-content-center mx-auto position-relative"
                            style="width: 48px; height: 48px; overflow: hidden;">
                            <img
                              v-if="it.imageUrl"
                              :src="resolveImageUrl(it.imageUrl)"
                              alt="Item"
                              class="w-100 h-100 object-fit-cover rounded cursor-pointer"
                              @click="previewFullImage(it.imageUrl)" />
                            <i v-else class="bi bi-image text-muted fs-5"></i>
                          </div>
                        </td>

                        <!-- Name -->
                        <td>
                          <div class="fw-semibold text-dark">{{ it.name }}</div>
                          <small v-if="it.code" class="text-muted font-monospace">{{ it.code }}</small>
                        </td>

                        <!-- Brand / Size -->
                        <td>
                          <div>{{ it.brandName || '-' }}</div>
                          <small class="text-muted">{{ it.sizeName || '' }} {{ it.colorName ? `(${it.colorName})` : '' }}</small>
                        </td>

                        <!-- Upload or Link Input based on Superadmin mode -->
                        <td>
                          <!-- Case A: Only Google Drive Mode -->
                          <div v-if="mediaUploadMode === 'google_drive'">
                            <div class="input-group input-group-sm">
                              <span class="input-group-text bg-light text-muted">
                                <i class="bi bi-google"></i>
                              </span>
                              <input
                                v-model.trim="it.imageUrl"
                                type="text"
                                class="form-control form-control-sm font-monospace"
                                placeholder="গুগল ড্রাইভ লিংক পেস্ট করুন..." />
                              <button
                                v-if="it.imageUrl"
                                type="button"
                                class="btn btn-outline-secondary"
                                title="মুছুন"
                                @click="it.imageUrl = ''">
                                <i class="bi bi-x-lg"></i>
                              </button>
                            </div>
                            <small v-if="isGoogleDriveLink(it.imageUrl)" class="text-success fw-bold d-block mt-0.5" style="font-size: 0.68rem;">
                              <i class="bi bi-check-circle-fill me-1"></i>ড্রাইভ লিংক সংযুক্ত
                            </small>
                          </div>

                          <!-- Case B: Only Direct File Upload Mode -->
                          <div v-else-if="mediaUploadMode === 'direct_upload'" class="d-flex align-items-center gap-2">
                            <label
                              class="btn btn-outline-primary btn-xs mb-0 d-inline-flex align-items-center gap-1.5 cursor-pointer"
                              :class="{ 'disabled': it.uploading }">
                              <span v-if="it.uploading" class="spinner-border spinner-border-sm" role="status"></span>
                              <i v-else class="bi bi-cloud-arrow-up-fill"></i>
                              <span>{{ it.imageUrl ? 'ছবি পরিবর্তন' : 'ফাইল আপলোড' }}</span>
                              <input
                                type="file"
                                accept="image/*"
                                class="d-none"
                                :disabled="it.uploading"
                                @change="handleItemFileUpload($event, it)" />
                            </label>
                            <span v-if="it.imageUrl" class="badge bg-success-subtle text-success border font-monospace" style="font-size: 0.7rem;">
                              আপলোড সম্পন্ন
                            </span>
                            <button
                              v-if="it.imageUrl"
                              type="button"
                              class="btn btn-xs btn-outline-danger"
                              title="ছবি মুছুন"
                              @click="it.imageUrl = ''">
                              <i class="bi bi-trash"></i>
                            </button>
                          </div>

                          <!-- Case C: Both Modes (Hybrid) -->
                          <div v-else>
                            <div class="input-group input-group-sm">
                              <input
                                v-model.trim="it.imageUrl"
                                type="text"
                                class="form-control form-control-sm font-monospace"
                                placeholder="ড্রাইভ লিংক পেস্ট করুন..." />
                              <label
                                class="btn btn-outline-primary d-inline-flex align-items-center gap-1 cursor-pointer mb-0"
                                :class="{ 'disabled': it.uploading }"
                                title="ডিভাইস থেকে ফাইল নির্বাচন করুন">
                                <span v-if="it.uploading" class="spinner-border spinner-border-sm" role="status"></span>
                                <i v-else class="bi bi-upload"></i>
                                <span class="d-none d-sm-inline">ফাইল</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  class="d-none"
                                  :disabled="it.uploading"
                                  @change="handleItemFileUpload($event, it)" />
                              </label>
                              <button
                                v-if="it.imageUrl"
                                type="button"
                                class="btn btn-outline-danger"
                                title="ছবি মুছুন"
                                @click="it.imageUrl = ''">
                                <i class="bi bi-x"></i>
                              </button>
                            </div>
                            <small v-if="isGoogleDriveLink(it.imageUrl)" class="text-success fw-bold d-block mt-0.5" style="font-size: 0.68rem;">
                              <i class="bi bi-google me-1"></i>গুগল ড্রাইভ লিংক সংযুক্ত
                            </small>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="modal-footer border-top py-2 px-3 d-flex justify-content-between">
            <button
              type="button"
              class="btn btn-sm btn-outline-secondary"
              @click="closeAttachmentModal">
              বন্ধ করুন
            </button>

            <button
              type="button"
              class="btn btn-sm btn-primary px-3 d-inline-flex align-items-center gap-1 shadow-sm"
              :disabled="savingAttachments"
              @click="saveAttachments">
              <span v-if="savingAttachments" class="spinner-border spinner-border-sm me-1" role="status"></span>
              <i v-else class="bi bi-check2-circle"></i>
              <span>সংরক্ষণ করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ফুল স্ক্রিন ইমেজ প্রিভিউ মোডাল -->
    <div
      v-if="fullImageUrl"
      class="modal fade show d-block"
      style="background: rgba(0, 0, 0, 0.85); z-index: 1090;"
      tabindex="-1"
      @click="fullImageUrl = ''">
      <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content bg-transparent border-0 text-center">
          <div class="position-relative d-inline-block mx-auto">
            <button
              type="button"
              class="btn btn-close btn-close-white position-absolute top-0 end-0 m-2"
              @click="fullImageUrl = ''"></button>
            <img :src="resolveImageUrl(fullImageUrl)" alt="Full Preview" class="img-fluid rounded shadow-lg" style="max-height: 85vh;" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import axios from "axios";
import { computed, inject, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import Select from "@/components/Select.vue";
import { onCatalogUpdated } from "@/helpers/catalog-sync";
import { matchProductSearch, filterProductSelectOption } from "@/helpers/product-search";

const route = useRoute();
const router = useRouter();

// Breadcrumb & Page Title injection
const setBreadcrumbs = inject<((crumbs: any[] | null) => void) | null>("setBreadcrumbs", null);
const setPageTitle = inject<((t: string) => void) | null>("setPageTitle", null);

// Master Catalog Data
const categoriesList = ref<any[]>([]);
const subCategoriesList = ref<any[]>([]);
const productTypesList = ref<any[]>([]);
const brandsList = ref<any[]>([]);
const sizesList = ref<any[]>([]);
const colorsList = ref<any[]>([]);
const unitsList = ref<any[]>([]);
const challanTypesList = ref<any[]>([]);
const vendorTypesList = ref<any[]>([]);
const paymentMethodsList = ref<any[]>([]);
const suppliersList = ref<any[]>([]);
const manufacturersList = ref<any[]>([]);
const purchasesList = ref<any[]>([]);
const itemsList = ref<any[]>([]);

// View State & Component Data
const activeView = ref<"form" | "list" | "details">(route?.query?.view === "form" ? "form" : "list");
const selectedPurchase = ref<any>(null);
const editingPurchaseId = ref<number | null>(null);
const submitting = ref(false);
const loadingPurchases = ref(false);
const searchQuery = ref("");
const filterBrandId = ref<string | number>("all");
const filterVendorId = ref<string>("all");
const filterStartDate = ref<string>("");
const filterEndDate = ref<string>("");
const openActionMenuId = ref<number | null>(null);
const itemsTableContainer = ref<HTMLElement | null>(null);

function toggleActionMenu(id: number, event?: Event) {
  if (event) {
    event.stopPropagation();
  }
  openActionMenuId.value = openActionMenuId.value === id ? null : id;
}

function handleGlobalClick() {
  openActionMenuId.value = null;
}

function switchView(view: "form" | "list" | "details") {
  activeView.value = view;
  if (view !== "details" && router) {
    router.replace({ query: { ...route.query, view } });
  }
}

function openNewPurchaseForm() {
  editingPurchaseId.value = null;
  resetForm();
  switchView("form");
}

function updateBreadcrumb() {
  if (activeView.value === "list") {
    if (setBreadcrumbs) {
      setBreadcrumbs([{ label: "ক্রয় তালিকা" }]);
    } else if (setPageTitle) {
      setPageTitle("ক্রয় তালিকা");
    }
  } else if (activeView.value === "form") {
    if (editingPurchaseId.value) {
      const editLabel = form.challanNumber ? `চালান এডিট (${form.challanNumber})` : "চালান এডিট";
      if (setBreadcrumbs) {
        setBreadcrumbs([
          {
            label: "ক্রয় তালিকা",
            onClick: () => switchView("list")
          },
          {
            label: editLabel
          }
        ]);
      } else if (setPageTitle) {
        setPageTitle(editLabel);
      }
    } else {
      if (setBreadcrumbs) {
        setBreadcrumbs([{ label: "নতুন ক্রয়" }]);
      } else if (setPageTitle) {
        setPageTitle("নতুন ক্রয়");
      }
    }
  } else if (activeView.value === "details") {
    const challanNo = selectedPurchase.value?.challanNumber;
    const detailsLabel = challanNo ? `চালানের বিস্তারিত (নং: ${challanNo})` : "চালানের বিস্তারিত";
    if (setBreadcrumbs) {
      setBreadcrumbs([
        {
          label: "ক্রয় তালিকা",
          onClick: () => switchView("list")
        },
        {
          label: detailsLabel
        }
      ]);
    } else if (setPageTitle) {
      setPageTitle(detailsLabel);
    }
  }
}

watch(
  () => route?.query?.view,
  (newView) => {
    if (newView === "form") {
      activeView.value = "form";
    } else if (newView === "list" || !newView) {
      activeView.value = "list";
    }
  },
  { immediate: true }
);

watch(
  [activeView, selectedPurchase, editingPurchaseId],
  () => {
    updateBreadcrumb();
  },
  { immediate: true }
);

// Toast Notification
const toast = reactive({
  show: false,
  message: "",
  type: "success" as "success" | "danger" | "warning" | "info"
});

function showToast(message: string, type: "success" | "danger" | "warning" | "info" = "success") {
  toast.message = message;
  toast.type = type;
  toast.show = true;
  setTimeout(() => {
    toast.show = false;
  }, 4000);
}

// Bengali Number Converter
function toBengaliNumber(num: number | string | null | undefined): string {
  if (num === null || num === undefined) return "০";
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/[0-9]/g, (w) => bengaliDigits[+w]);
}

// Payment method display name (ইংরেজি থাকবে, কিন্তু ডাবল হবে না)
function formatPaymentMethodName(pm: any): string {
  if (!pm) return "";
  const name = typeof pm === "string" ? pm : (pm.name || "");
  const code = typeof pm === "object" ? (pm.code || "") : "";
  // যদি নামের মধ্যেই ইতিমধ্যে ইংরেজি থাকে (যেমন: "নগদ / ক্যাশ (Cash)"), তবে নতুন করে কোড ডাবল হবে না
  if (/[a-zA-Z]/.test(name)) {
    return name;
  }
  // অন্যথায় যদি কোড থাকে, তবে একবার যুক্ত হবে
  if (code) {
    return `${name} (${code})`;
  }
  return name;
}

// পণ্যের নাম থেকে সাইজের অংশ এবং ডিজাইন কোড বাদ দেওয়ার ফাংশন (যেহেতু পাশে আলাদা সাইজ ফিল্ড রয়েছে)
function cleanItemName(name: string): string {
  if (!name) return "";
  // Strip legacy size suffix (e.g. ' সাইজ-ফ্রি') and design codes (e.g. '_DGN001') to get pure product family name
  return name
    .replace(/\s*\(\s*(?:সাইজ|size)[\s\-:—].*?\)/i, "")
    .replace(/\s+(?:সাইজ|size)[\s\-:—].*$/i, "")
    .replace(/_DGN\d+.*$/i, "")
    .trim();
}

// Today date strings (Format: DD/MM/YYYY)
const now = new Date();
const todayISO = now.toISOString().split("T")[0];
const day = String(now.getDate()).padStart(2, "0");
const month = String(now.getMonth() + 1).padStart(2, "0");
const year = now.getFullYear();
const todayFormatted = `${day}/${month}/${year}`;

// Form state
interface PurchaseItemRow {
  itemId: number | "";
  categoryId: number | "";
  subCategoryId: number | "";
  brandId: number | "";
  sizeId: number | "";
  colorId: number | "";
  unitId: number | "";
  name: string;
  code: string;
  designCode?: string;
  isCodeCustomized?: boolean;
  quantity: number | "";
  unitPrice: number | "";
  totalPrice: number;
  sellingPrice?: number | "";
  vatRate?: number | "";
  priceExclVat?: number;
  unitPriceExclVat?: number;
}

const editingIndex = ref<number | null>(null);

const currentItem = reactive<PurchaseItemRow & { vatRate: number | "" }>({
  itemId: "",
  categoryId: "",
  subCategoryId: "",
  brandId: "",
  sizeId: "",
  colorId: "",
  unitId: "",
  name: "",
  code: "",
  designCode: "",
  isCodeCustomized: false,
  quantity: "" as any,
  unitPrice: "" as any,
  totalPrice: 0,
  sellingPrice: "" as any,
  vatRate: "" as any,
  priceExclVat: 0,
  unitPriceExclVat: 0
});

// ভ্যাট মোড (ভ্যাট ছাড়া vs ভ্যাট সহ)
const vatMode = ref<"excl" | "incl">("excl");

// ভ্যাট ছাড়া প্রতি পিসের একক মূল্য
const currentItemUnitCostExclVat = computed(() => {
  const unit = Number(currentItem.unitPrice) || 0;
  const vat = Number(currentItem.vatRate) || 0;
  if (vatMode.value === "excl") {
    return unit;
  } else {
    // ভ্যাট সহ ইনপুট হলে, ভ্যাট ছাড়া একক দর = unit / (1 + vat / 100)
    return vat > 0 ? Number((unit / (1 + vat / 100)).toFixed(2)) : unit;
  }
});

// ভ্যাট ছাড়া পণ্যের মূল মোট মূল্য: quantity * currentItemUnitCostExclVat
const currentItemTotalExclVat = computed(() => {
  const qty = Number(currentItem.quantity) || 0;
  const unitExcl = currentItemUnitCostExclVat.value;
  return Number((qty * unitExcl).toFixed(2));
});

// ভ্যাট সহ প্রতি পিসের একক মূল্য
const currentItemUnitCost = computed(() => {
  const unit = Number(currentItem.unitPrice) || 0;
  const vat = Number(currentItem.vatRate) || 0;
  if (vatMode.value === "incl") {
    return unit.toFixed(2);
  } else {
    // ভ্যাট ছাড়া ইনপুট হলে, ভ্যাট সহ একক দর = unit * (1 + vat / 100)
    const withVat = unit * (1 + vat / 100);
    return withVat.toFixed(2);
  }
});

// ভ্যাট সহ পণ্যের মোট মূল্য: quantity * currentItemUnitCost
const currentItemPriceWithVat = computed(() => {
  const qty = Number(currentItem.quantity) || 0;
  const unitIncl = parseFloat(currentItemUnitCost.value) || 0;
  return (qty * unitIncl).toFixed(2);
});

// ভ্যাটের মোট টাকা
const currentItemVatAmount = computed(() => {
  const totalIncl = parseFloat(currentItemPriceWithVat.value) || 0;
  const totalExcl = currentItemTotalExclVat.value;
  return Math.max(0, totalIncl - totalExcl);
});

// ব্যাকওয়ার্ড কম্প্যাটিবিলিটি এলিয়াস
const currentItemPriceExclVat = currentItemPriceWithVat;

// নির্বাচিত পণ্যের সাব-ক্যাটাগরি বা ক্যাটাগরি অনুযায়ী ফিল্টার করা ব্র্যান্ড তালিকা
const filteredBrandsList = computed(() => {
  // যদি পণ্য সিলেক্ট করা থাকে, তবে ব্র্যান্ড স্বয়ংক্রিয়ভাবে ঐ পণ্যের ব্র্যান্ডেই সীমাবদ্ধ থাকবে
  if (currentItem.itemId) {
    const selectedItem = itemsList.value.find((it) => Number(it.id) === Number(currentItem.itemId));
    if (selectedItem) {
      const bId = selectedItem.brandId || selectedItem.brand?.id;
      const bObj = brandsList.value.find((b: any) => Number(b.id) === Number(bId)) || selectedItem.brand;
      if (bObj) return [bObj];
    }
  }

  const subCatId = currentItem.subCategoryId;
  const catId = currentItem.categoryId;

  if (subCatId) {
    const itemsInSubCat = itemsList.value.filter(
      (it: any) => String(it.subCategoryId ?? it.sub_category_id ?? it.subCategory?.id ?? "") === String(subCatId)
    );
    const brandIdsInItems = new Set(itemsInSubCat.map((it: any) => Number(it.brandId || it.brand?.id)).filter(Boolean));
    const matched = brandsList.value.filter(
      (b: any) =>
        brandIdsInItems.has(Number(b.id)) ||
        String(b.subCategoryId ?? b.sub_category_id ?? b.subCategory?.id ?? "") === String(subCatId)
    );
    if (matched.length > 0) {
      if (currentItem.brandId && !matched.some((b: any) => Number(b.id) === Number(currentItem.brandId))) {
        const sel = brandsList.value.find((b: any) => Number(b.id) === Number(currentItem.brandId));
        if (sel) return [sel, ...matched];
      }
      return matched;
    }
  }

  if (catId) {
    const itemsInCat = itemsList.value.filter(
      (it: any) => String(it.categoryId ?? it.category_id ?? it.category?.id ?? "") === String(catId)
    );
    const brandIdsInItems = new Set(itemsInCat.map((it: any) => Number(it.brandId || it.brand?.id)).filter(Boolean));
    const matched = brandsList.value.filter(
      (b: any) =>
        brandIdsInItems.has(Number(b.id)) ||
        String(b.categoryId ?? b.category_id ?? b.category?.id ?? "") === String(catId)
    );
    if (matched.length > 0) {
      if (currentItem.brandId && !matched.some((b: any) => Number(b.id) === Number(currentItem.brandId))) {
        const sel = brandsList.value.find((b: any) => Number(b.id) === Number(currentItem.brandId));
        if (sel) return [sel, ...matched];
      }
      return matched;
    }
  }

  return brandsList.value;
});

// নির্বাচিত পণ্যের সাব-ক্যাটাগরি বা ক্যাটাগরি অনুযায়ী ফিল্টার করা সাইজ তালিকা (শুধুমাত্র ঐ পণ্য পরিবারের বিদ্যমান সাইজসমূহ)
const filteredSizesList = computed(() => {
  if (currentItem.itemId) {
    const selectedItem = itemsList.value.find((it) => Number(it.id) === Number(currentItem.itemId));
    if (selectedItem) {
      const baseName = cleanItemName(selectedItem.name || "").trim().toLowerCase();
      const subCatId = Number(selectedItem.subCategoryId ?? selectedItem.sub_category_id ?? selectedItem.subCategory?.id);
      const brandId = Number(selectedItem.brandId ?? selectedItem.brand_id ?? selectedItem.brand?.id);
      const productTypeId = Number(selectedItem.productTypeId ?? selectedItem.product_type_id ?? selectedItem.productType?.id);

      // Sibling items that belong to the SAME product design/family
      const siblingItems = itemsList.value.filter((it: any) => {
        const itSub = Number(it.subCategoryId ?? it.sub_category_id ?? it.subCategory?.id);
        const itBrand = Number(it.brandId ?? it.brand_id ?? it.brand?.id);
        const itType = Number(it.productTypeId ?? it.product_type_id ?? it.productType?.id);
        const itName = cleanItemName(it.name || "").trim().toLowerCase();

        // 1. Exact base name match with same subCategory and brand
        if (itName && baseName && itName === baseName && (!subCatId || itSub === subCatId) && (!brandId || itBrand === brandId)) {
          return true;
        }
        // 2. Subcategory + brand + productType match
        if (subCatId && brandId && productTypeId && itSub === subCatId && itBrand === brandId && itType === productTypeId) {
          return true;
        }
        return false;
      });

      const availableSizeIds = new Set(
        siblingItems.map((it: any) => Number(it.sizeId ?? it.size_id ?? it.size?.id)).filter(Boolean)
      );

      // If sibling items found, ONLY return those sizes!
      if (availableSizeIds.size > 0) {
        const matched = sizesList.value.filter((s: any) => availableSizeIds.has(Number(s.id)));
        if (matched.length > 0) return matched;
      }
    }
  }

  const subCatId = currentItem.subCategoryId;
  const catId = currentItem.categoryId;

  if (subCatId) {
    const itemsInSubCat = itemsList.value.filter(
      (it: any) => String(it.subCategoryId ?? it.sub_category_id ?? it.subCategory?.id ?? "") === String(subCatId)
    );
    const sizeIdsInItems = new Set(itemsInSubCat.map((it: any) => Number(it.sizeId || it.size?.id)).filter(Boolean));
    const matched = sizesList.value.filter(
      (s: any) =>
        sizeIdsInItems.has(Number(s.id)) ||
        String(s.subCategoryId ?? s.sub_category_id ?? "") === String(subCatId)
    );
    if (matched.length > 0) {
      if (currentItem.sizeId && !matched.some((s: any) => Number(s.id) === Number(currentItem.sizeId))) {
        const sel = sizesList.value.find((s: any) => Number(s.id) === Number(currentItem.sizeId));
        if (sel) return [sel, ...matched];
      }
      return matched;
    }
  }

  if (catId) {
    const itemsInCat = itemsList.value.filter(
      (it: any) => String(it.categoryId ?? it.category_id ?? it.category?.id ?? "") === String(catId)
    );
    const sizeIdsInItems = new Set(itemsInCat.map((it: any) => Number(it.sizeId || it.size?.id)).filter(Boolean));
    const matched = sizesList.value.filter(
      (s: any) =>
        sizeIdsInItems.has(Number(s.id)) ||
        String(s.categoryId ?? s.category_id ?? "") === String(catId)
    );
    if (matched.length > 0) {
      if (currentItem.sizeId && !matched.some((s: any) => Number(s.id) === Number(currentItem.sizeId))) {
        const sel = sizesList.value.find((s: any) => Number(s.id) === Number(currentItem.sizeId));
        if (sel) return [sel, ...matched];
      }
      return matched;
    }
  }

  return sizesList.value;
});

// নির্বাচিত পণ্যের সাব-ক্যাটাগরি বা ক্যাটাগরি অনুযায়ী ফিল্টার করা একক তালিকা
const filteredUnitsList = computed(() => {
  // পণ্য সিলেক্ট করা থাকলে একক স্বয়ংক্রিয়ভাবে ঐ পণ্যের এককেই সীমাবদ্ধ থাকবে
  if (currentItem.itemId) {
    const selectedItem = itemsList.value.find((it) => Number(it.id) === Number(currentItem.itemId));
    if (selectedItem) {
      const uId = selectedItem.unitId || selectedItem.unit?.id;
      const uObj = unitsList.value.find((u: any) => Number(u.id) === Number(uId)) || selectedItem.unit;
      if (uObj) return [uObj];
    }
  }

  const subCatId = currentItem.subCategoryId;
  const catId = currentItem.categoryId;
  let list: any[] = [];

  if (subCatId) {
    const matched = unitsList.value.filter(
      (u: any) => String(u.subCategoryId ?? u.sub_category_id ?? "") === String(subCatId) && (u.isActive ?? true)
    );
    if (matched.length > 0) list = matched;
  }

  if (list.length === 0 && catId) {
    const matched = unitsList.value.filter(
      (u: any) => String(u.categoryId ?? u.category_id ?? "") === String(catId) && (u.isActive ?? true)
    );
    if (matched.length > 0) list = matched;
  }

  if (list.length === 0) {
    const unassigned = unitsList.value.filter(
      (u: any) => !u.categoryId && !u.subCategoryId && (u.isActive ?? true)
    );
    list = unassigned.length > 0 ? unassigned : unitsList.value.filter((u: any) => u.isActive ?? true);
  }

  if (currentItem.unitId && !list.some((u: any) => Number(u.id) === Number(currentItem.unitId))) {
    const sel = unitsList.value.find((u: any) => Number(u.id) === Number(currentItem.unitId));
    if (sel) list = [sel, ...list];
  }

  // Deduplicate by name & shortName to guarantee no duplicate unit options appear in dropdown
  const seen = new Set<string>();
  return list.filter((u: any) => {
    const key = `${(u.name || "").trim().toLowerCase()}_${(u.shortName || "").trim().toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
});

const form = reactive({
  challanTypeId: "" as number | "",
  challanNumber: "",
  challanDate: todayISO,
  supplierId: "" as number | "",
  manufacturerId: "" as number | "",
  paymentMethod: "cash",
  otherExpenses: 0,
  serviceCharge: 0,
  discountAmount: 0,
  paidAmount: "" as number | "",
  notes: "",
  items: [] as PurchaseItemRow[]
});

// Active Payment Methods from SuperAdmin Settings
const activePaymentMethods = computed(() => {
  return paymentMethodsList.value.filter((pm) => pm.isActive);
});

// Vendor toggle & dynamic master list
const vendorType = ref<string>("supplier");

const activeVendorTypes = computed(() => {
  return vendorTypesList.value.filter((vt) => vt.isActive);
});

// Challan Type & Bill of Entry check
const selectedChallanType = computed(() => {
  if (!form.challanTypeId) return null;
  return challanTypesList.value.find((ct) => String(ct.id) === String(form.challanTypeId)) || null;
});

const isBillOfEntry = computed(() => {
  const ct = selectedChallanType.value;
  if (!ct) return false;
  const name = (ct.name || "").toLowerCase().trim();
  const code = (ct.code || "").toLowerCase().trim();
  return (
    name.includes("বিল অব এন্ট্রি") ||
    name.includes("বিল অফ এন্ট্রি") ||
    name.includes("bill of entry") ||
    code === "bill_of_entry" ||
    code.includes("entry")
  );
});

const exporterVendorType = computed(() => {
  return (
    activeVendorTypes.value.find((vt) => {
      const name = (vt.name || "").toLowerCase().trim();
      const code = (vt.code || "").toLowerCase().trim();
      return name.includes("রপ্তানি") || code.includes("export");
    }) || null
  );
});

const hasExporterInVendorTypes = computed(() => !!exporterVendorType.value);

const previousVendorTypeBeforeFreeze = ref<string>("");

const selectedVendorTypeName = computed(() => {
  const current = (vendorType.value || "").trim().toLowerCase();
  const selectedVt = activeVendorTypes.value.find(
    (vt) => (vt.code || "").toLowerCase() === current || vt.name.toLowerCase() === current || String(vt.id) === current
  );
  if (selectedVt) return selectedVt.name;
  if (current === "manufacturer" || current.includes("প্রস্তুত")) return "প্রস্তুতকারী";
  if (current === "exporter" || current.includes("রপ্তানি")) return "রপ্তানিকারক";
  return vendorType.value || "সাপ্লায়ার";
});

const isManufacturerVendor = computed(() => {
  const selectedVt = activeVendorTypes.value.find(
    (vt) => vt.code === vendorType.value || vt.name === vendorType.value || String(vt.id) === String(vendorType.value)
  );
  if (selectedVt) {
    return (selectedVt.code || "").toLowerCase() === "manufacturer" || selectedVt.name.includes("প্রস্তুতকারী") || selectedVt.name.includes("প্রস্তুতকারক");
  }
  return vendorType.value === "manufacturer" || vendorType.value === "প্রস্তুতকারী" || vendorType.value === "প্রস্তুতকারক";
});

const selectedPartnerId = ref<string>("");

function onPartnerChange() {
  if (!selectedPartnerId.value) {
    form.supplierId = "";
    form.manufacturerId = "";
    return;
  }
  const [source, idStr] = String(selectedPartnerId.value).split(":");
  const id = Number(idStr);
  if (source === "manufacturer") {
    form.manufacturerId = id;
    form.supplierId = "";
  } else {
    form.supplierId = id;
    form.manufacturerId = "";
  }
}

function onVendorTypeChange() {
  selectedPartnerId.value = "";
  form.supplierId = "";
  form.manufacturerId = "";
}

// Watch for changes in Challan Type: if Bill of Entry, auto-set to exporter & freeze
watch(
  () => isBillOfEntry.value,
  (isBOE, oldBOE) => {
    if (isBOE) {
      if (!oldBOE) {
        previousVendorTypeBeforeFreeze.value = vendorType.value;
      }
      const exporterVal = exporterVendorType.value
        ? exporterVendorType.value.code || exporterVendorType.value.name
        : "রপ্তানিকারক";
      vendorType.value = exporterVal;
      onVendorTypeChange();
    } else if (oldBOE) {
      // Switched away from Bill of Entry -> unfreeze and restore previous or fallback
      if (previousVendorTypeBeforeFreeze.value) {
        vendorType.value = previousVendorTypeBeforeFreeze.value;
      } else if (activeVendorTypes.value.length > 0) {
        vendorType.value = activeVendorTypes.value[0].code || activeVendorTypes.value[0].name;
      } else {
        vendorType.value = "supplier";
      }
      onVendorTypeChange();
    }
  }
);

// If active vendor types load and isBillOfEntry is already true, ensure vendorType points to exporter
watch(
  exporterVendorType,
  (exp) => {
    if (isBillOfEntry.value && exp) {
      vendorType.value = exp.code || exp.name;
    }
  }
);

const filteredVendorsBySelectedType = computed(() => {
  const currentType = (vendorType.value || "").trim().toLowerCase();
  const currentTypeName = (selectedVendorTypeName.value || "").trim().toLowerCase();

  // If manufacturer
  if (isManufacturerVendor.value) {
    return manufacturersList.value.map((m) => ({
      id: m.id,
      name: m.name,
      mobile: m.mobile,
      address: m.factoryAddress || m.address || "",
      source: "manufacturer" as const
    }));
  }

  // Filter from suppliersList & manufacturersList matching this vendorType
  const isExporterMode = currentType.includes("export") || currentTypeName.includes("রপ্তানি");

  const matchedFromSuppliers = suppliersList.value.filter((s) => {
    const sVt = (s.vendorType || "supplier").trim().toLowerCase();
    if (isExporterMode) {
      return sVt.includes("export") || sVt.includes("রপ্তানি") || sVt === currentType;
    }
    if (currentType === "supplier" || currentTypeName === "সাপ্লায়ার") {
      return !s.vendorType || sVt === "supplier" || sVt === "সাপ্লায়ার";
    }
    return sVt === currentType || sVt === currentTypeName;
  }).map((s) => ({
    id: s.id,
    name: s.name,
    mobile: s.mobile,
    address: s.address || "",
    source: "supplier" as const
  }));

  const matchedFromManufacturers = manufacturersList.value.filter((m) => {
    if (!m.vendorType) return false;
    const mVt = m.vendorType.trim().toLowerCase();
    if (isExporterMode) {
      return mVt.includes("export") || mVt.includes("রপ্তানি") || mVt === currentType;
    }
    return mVt === currentType || mVt === currentTypeName;
  }).map((m) => ({
    id: m.id,
    name: m.name,
    mobile: m.mobile,
    address: m.factoryAddress || m.address || "",
    source: "manufacturer" as const
  }));

  const combined = [...matchedFromSuppliers, ...matchedFromManufacturers];

  // If no specific partner is registered under this custom type yet, fallback to all suppliers so dropdown is not empty
  if (combined.length === 0 && currentType !== "supplier" && currentTypeName !== "সাপ্লায়ার") {
    return suppliersList.value.map((s) => ({
      id: s.id,
      name: s.name,
      mobile: s.mobile,
      address: s.address || "",
      source: "supplier" as const
    }));
  }

  return combined;
});

const selectedPartner = computed(() => {
  if (!selectedPartnerId.value) return null;
  return (
    filteredVendorsBySelectedType.value.find(
      (v) => `${v.source}:${v.id}` === selectedPartnerId.value
    ) || null
  );
});

const selectedPartnerName = computed(() => {
  return selectedPartner.value?.name || "";
});

/**
 * স্মার্ট বারকোড ফর্মুলা (পদ্ধতি ২: ৭-৮ ক্যারেক্টার):
 * ভ্যারিয়েন্ট হেক্স (৪ ডিজিট) - সাল লাস্ট ডিজিট (১ ডিজিট) মাস হেক্স (১ ডিজিট) ব্যাচ (১ ডিজিট)
 * উদাহরণ: ভ্যারিয়েন্ট আইডি 0009 - 2026 এর 6 + নভেম্বর B + ব্যাচ 1 -> 0009-6B1
 */
function generateCurrentItemBarcode(force: boolean = false) {
  if (!force && currentItem.isCodeCustomized && currentItem.code) {
    return;
  }
  if (!currentItem.itemId) {
    currentItem.code = "";
    return;
  }

  const itemIdNum = Number(currentItem.itemId || 0);
  const hexItem = itemIdNum.toString(16).toUpperCase().padStart(4, "0");

  let d = form.challanDate ? new Date(form.challanDate) : new Date();
  if (isNaN(d.getTime())) d = new Date();
  const yearDigit = String(d.getFullYear()).slice(-1);
  const monthHex = (d.getMonth() + 1).toString(16).toUpperCase();
  const batch = "1";

  currentItem.code = `${hexItem}-${yearDigit}${monthHex}${batch}`;
}

function onCurrentItemBrandChange() {
  generateCurrentItemBarcode(true);
}

function onCurrentItemSizeChange() {
  const newSizeId = Number(currentItem.sizeId);
  if (newSizeId) {
    const currentItemObj = itemsList.value.find((it) => Number(it.id) === Number(currentItem.itemId));
    const baseName = cleanItemName(currentItemObj?.name || currentItem.name || "").trim().toLowerCase();
    const subCatId = Number(currentItem.subCategoryId || (currentItemObj?.subCategoryId ?? currentItemObj?.sub_category_id ?? currentItemObj?.subCategory?.id));
    const brandId = Number(currentItem.brandId || (currentItemObj?.brandId ?? currentItemObj?.brand_id ?? currentItemObj?.brand?.id));
    const productTypeId = Number(currentItemObj?.productTypeId ?? currentItemObj?.product_type_id ?? currentItemObj?.productType?.id);

    // 1. Match by clean base name and size
    let match = itemsList.value.find((it: any) => {
      const itSize = Number(it.sizeId ?? it.size_id ?? it.size?.id);
      const itName = cleanItemName(it.name || "").trim().toLowerCase();
      return itSize === newSizeId && itName === baseName;
    });

    // 2. Match by subCategoryId + brandId + productTypeId + size
    if (!match && subCatId && brandId && productTypeId) {
      match = itemsList.value.find((it: any) => {
        const itSize = Number(it.sizeId ?? it.size_id ?? it.size?.id);
        const itSub = Number(it.subCategoryId ?? it.sub_category_id ?? it.subCategory?.id);
        const itBrand = Number(it.brandId ?? it.brand_id ?? it.brand?.id);
        const itType = Number(it.productTypeId ?? it.product_type_id ?? it.productType?.id);
        return itSize === newSizeId && itSub === subCatId && itBrand === brandId && itType === productTypeId;
      });
    }

    // 3. Fallback match by subCategoryId + brandId + size
    if (!match && subCatId && brandId) {
      match = itemsList.value.find((it: any) => {
        const itSize = Number(it.sizeId ?? it.size_id ?? it.size?.id);
        const itSub = Number(it.subCategoryId ?? it.sub_category_id ?? it.subCategory?.id);
        const itBrand = Number(it.brandId ?? it.brand_id ?? it.brand?.id);
        return itSize === newSizeId && itSub === subCatId && itBrand === brandId;
      });
    }

    if (match) {
      currentItem.itemId = match.id;
      currentItem.name = getItemDropdownDisplayName(match) || match.name;
      currentItem.designCode = match.designCode || "";
      currentItem.sizeId = match.sizeId ?? match.size_id ?? (match.size?.id ?? newSizeId);
      if (match.unitId || match.unit?.id) {
        currentItem.unitId = match.unitId ?? match.unit?.id;
      }
    }
  }
  generateCurrentItemBarcode(true);
}

function onCurrentItemColorChange() {
  generateCurrentItemBarcode(true);
}

function onCurrentItemSelect(val?: any) {
  const itemId = (val && typeof val === 'object' ? val.id : val) || Number(currentItem.itemId);
  const selected = itemsList.value.find((it) => Number(it.id) === Number(itemId));
  if (selected) {
    currentItem.itemId = selected.id;
    currentItem.name = getItemDropdownDisplayName(selected) || selected.name;
    currentItem.designCode = selected.designCode || "";
    currentItem.categoryId = selected.categoryId ?? selected.category_id ?? (selected.category?.id ?? "");
    currentItem.subCategoryId = selected.subCategoryId ?? selected.sub_category_id ?? (selected.subCategory?.id ?? "");
    currentItem.brandId = selected.brandId ?? selected.brand_id ?? (selected.brand?.id ?? "");
    currentItem.sizeId = selected.sizeId ?? selected.size_id ?? (selected.size?.id ?? "");
    // কালার ডিফল্ট খালি থাকবে যাতে ব্যবহারকারী চালানের নির্দিষ্ট কালার নিজেই নির্বাচন করতে পারেন
    currentItem.colorId = "";
    currentItem.unitId = selected.unitId ?? selected.unit_id ?? (selected.unit?.id ?? "");
    // নতুন এন্ট্রির জন্য ক্রয়মূল্য ও MRP খালি রাখা হচ্ছে যাতে ব্যবহারকারী নতুন চালানের প্রকৃত দর টাইপ করতে পারেন
    currentItem.unitPrice = "" as any;
    currentItem.sellingPrice = "" as any;
    generateCurrentItemBarcode(true);
  }
}

function addItemToList() {
  if (!currentItem.itemId && !currentItem.name.trim()) {
    showToast("অনুগ্রহ করে একটি পণ্য নির্বাচন করুন", "warning");
    return;
  }
  if (!currentItem.brandId) {
    showToast("অনুগ্রহ করে পণ্যের ব্র্যান্ড নির্বাচন করুন (ব্র্যান্ড বাধ্যতামূলক)", "warning");
    return;
  }
  if (!currentItem.sizeId) {
    showToast("অনুগ্রহ করে পণ্যের সাইজ নির্বাচন করুন", "warning");
    return;
  }
  if (!currentItem.unitId) {
    showToast("অনুগ্রহ করে পণ্যের একক নির্বাচন করুন", "warning");
    return;
  }
  if (currentItem.quantity === "" || currentItem.quantity === null || (Number(currentItem.quantity) || 0) <= 0) {
    showToast("অনুগ্রহ করে পণ্যের পরিমাণ উল্লেখ করুন (কমপক্ষে ১)", "warning");
    return;
  }
  if (!currentItem.colorId) {
    showToast("অনুগ্রহ করে পণ্যের কালার নির্বাচন করুন", "warning");
    return;
  }
  if (currentItem.unitPrice === "" || currentItem.unitPrice === null || (Number(currentItem.unitPrice) || 0) <= 0) {
    showToast("অনুগ্রহ করে একক ক্রয়মূল্য উল্লেখ করুন", "warning");
    return;
  }
  if (currentItem.sellingPrice !== "" && currentItem.sellingPrice !== null && (isNaN(Number(currentItem.sellingPrice)) || Number(currentItem.sellingPrice) < 0)) {
    showToast("অনুগ্রহ করে সঠিক MRP (একক বিক্রয়মূল্য) উল্লেখ করুন (না থাকলে ০ লিখুন)", "warning");
    return;
  }
  const mrpVal = currentItem.sellingPrice !== "" && currentItem.sellingPrice !== null && !isNaN(Number(currentItem.sellingPrice))
    ? Math.max(0, Number(currentItem.sellingPrice))
    : 0;

  if (currentItem.vatRate === "" || currentItem.vatRate === null || isNaN(Number(currentItem.vatRate)) || Number(currentItem.vatRate) < 0) {
    showToast("অনুগ্রহ করে ভ্যাট (%) উল্লেখ করুন (ভ্যাট না থাকলে ০ লিখুন)", "warning");
    return;
  }

  const p = getItemPricing(currentItem);

  const rowData: PurchaseItemRow = {
    itemId: currentItem.itemId,
    categoryId: currentItem.categoryId,
    subCategoryId: currentItem.subCategoryId,
    brandId: currentItem.brandId,
    sizeId: currentItem.sizeId,
    colorId: currentItem.colorId,
    unitId: currentItem.unitId,
    name: cleanItemName(currentItem.name).trim(),
    code: currentItem.code?.trim() || "",
    designCode: currentItem.designCode?.trim() || "",
    isCodeCustomized: currentItem.isCodeCustomized,
    quantity: Number(currentItem.quantity) || 1,
    unitPrice: Number(currentItem.unitPrice) || 0,
    totalPrice: p.totalWithVat,
    sellingPrice: mrpVal,
    vatRate: Number(currentItem.vatRate) || 0,
    priceExclVat: p.totalExclVat,
    unitPriceExclVat: p.unitExclVat
  };

  const duplicateIdx = form.items.findIndex((existing, idx) => {
    if (editingIndex.value !== null && idx === editingIndex.value) return false;
    const sameName = cleanItemName(existing.name).toLowerCase() === cleanItemName(rowData.name).toLowerCase();
    const sameItem =
      sameName &&
      (!existing.itemId || !rowData.itemId || Number(existing.itemId) === Number(rowData.itemId));
    const sameSize =
      existing.sizeId && rowData.sizeId
        ? Number(existing.sizeId) === Number(rowData.sizeId)
        : String(existing.sizeName || "").toLowerCase() === String(rowData.sizeName || "").toLowerCase();
    const sameColor =
      existing.colorId && rowData.colorId
        ? Number(existing.colorId) === Number(rowData.colorId)
        : String(existing.colorName || "").toLowerCase() === String(rowData.colorName || "").toLowerCase();
    return sameItem && sameSize && sameColor;
  });

  if (duplicateIdx !== -1) {
    showToast(`এই পণ্য, সাইজ ও কালার ইতিমধ্যে #${duplicateIdx + 1} নং রো-তে আছে! অনুগ্রহ করে সেটি এডিট করুন।`, "warning");
    return;
  }

  if (editingIndex.value !== null && editingIndex.value >= 0) {
    form.items[editingIndex.value] = rowData;
    showToast("পণ্য সফলভাবে আপডেট করা হয়েছে", "success");
    editingIndex.value = null;
  } else {
    // নতুন এন্ট্রি তালিকার সর্বপ্রথমে যুক্ত হবে যাতে ব্যবহারকারী তাৎক্ষণিকভাবে তা দেখতে পারেন
    form.items.unshift(rowData);
    showToast("পণ্য তালিকায় যুক্ত করা হয়েছে", "success");
    nextTick(() => {
      if (itemsTableContainer.value) {
        itemsTableContainer.value.scrollTop = 0;
      }
    });
  }

  resetCurrentItem();
}

function resetCurrentItem() {
  editingIndex.value = null;
  currentItem.itemId = "";
  currentItem.categoryId = "";
  currentItem.subCategoryId = "";
  currentItem.brandId = "";
  currentItem.sizeId = "";
  currentItem.colorId = "";
  currentItem.unitId = "";
  currentItem.name = "";
  currentItem.code = "";
  currentItem.designCode = "";
  currentItem.isCodeCustomized = false;
  currentItem.quantity = "" as any;
  currentItem.unitPrice = "" as any;
  currentItem.totalPrice = 0;
  currentItem.sellingPrice = "" as any;
  currentItem.vatRate = "" as any;
}

function editItem(index: number) {
  const it = form.items[index];
  if (!it) return;
  editingIndex.value = index;
  const targetCleanName = cleanItemName(it.name).toLowerCase();
  const directMatch = itemsList.value.find((x: any) => Number(x.id) === Number(it.itemId));
  const resolvedItem =
    directMatch && cleanItemName(directMatch.name).toLowerCase() === targetCleanName
      ? directMatch
      : itemsList.value.find(
          (x: any) =>
            cleanItemName(x.name).toLowerCase() === targetCleanName &&
            (!it.sizeId || Number(x.sizeId) === Number(it.sizeId))
        ) || directMatch;
  currentItem.itemId = resolvedItem ? resolvedItem.id : it.itemId;
  currentItem.categoryId = it.categoryId;
  currentItem.subCategoryId = it.subCategoryId;
  currentItem.brandId = it.brandId;
  currentItem.sizeId = it.sizeId;
  currentItem.colorId = it.colorId;
  currentItem.unitId = it.unitId;
  currentItem.name = cleanItemName(it.name);
  currentItem.code = it.code || "";
  currentItem.designCode = it.designCode || "";
  currentItem.isCodeCustomized = it.isCodeCustomized || false;
  currentItem.quantity = it.quantity;
  const qty = Number(it.quantity) || 1;
  currentItem.unitPrice = it.unitPrice !== undefined && it.unitPrice !== "" ? it.unitPrice : (qty > 0 ? Number((it.totalPrice / qty).toFixed(2)) : 0);
  currentItem.totalPrice = it.priceExclVat !== undefined ? it.priceExclVat : it.totalPrice;
  currentItem.sellingPrice = it.sellingPrice !== undefined && it.sellingPrice !== "" ? it.sellingPrice : 0;
  currentItem.vatRate = it.vatRate !== undefined && it.vatRate !== "" ? it.vatRate : 0;
}

function deleteItem(index: number) {
  if (editingIndex.value === index) {
    resetCurrentItem();
  } else if (editingIndex.value !== null && editingIndex.value > index) {
    editingIndex.value -= 1;
  }
  form.items.splice(index, 1);
  showToast("পণ্য তালিকা থেকে বাদ দেওয়া হয়েছে", "info");
}

function handleCalculate() {
  // ক্যালকুলেট বাটনের পরবর্তী কাজের জন্য প্রস্তুত
}

function getSizeName(sizeId: number | ""): string {
  if (!sizeId) return "-";
  const s = sizesList.value.find((sz) => sz.id === Number(sizeId));
  return s ? s.name : "-";
}

function getColor(colorId: number | ""): any {
  if (!colorId) return null;
  return colorsList.value.find((c) => Number(c.id) === Number(colorId)) || null;
}

function getColorName(colorId: number | ""): string {
  if (!colorId) return "-";
  const c = getColor(colorId);
  return c ? c.name : "-";
}

// -------------------------------------------------------------
// পণ্য তালিকা সর্টিং: কালার অনুযায়ী বর্ণানুক্রমিক এবং একই কালারের একাধিক সাইজ থাকলে পরপর (ক্রমানুসারে)
// -------------------------------------------------------------
const standardSizeOrder: Record<string, number> = {
  "free": 0,
  "free size": 0,
  "xxs": 1,
  "xs": 2,
  "s": 3,
  "m": 4,
  "l": 5,
  "xl": 6,
  "xxl": 7,
  "2xl": 7,
  "xxxl": 8,
  "3xl": 8,
  "4xl": 9,
  "5xl": 10,
  "6xl": 11
};

function compareSizes(aSize: any, bSize: any, aName: string = "", bName: string = ""): number {
  const aClean = (aName || aSize?.name || "").trim().toLowerCase();
  const bClean = (bName || bSize?.name || "").trim().toLowerCase();

  if (aClean === bClean) return 0;
  if (!aClean) return 1;
  if (!bClean) return -1;

  // ১. সাইজের ডাটাবেস sortOrder যদি থাকে
  const aOrder = Number(aSize?.sortOrder ?? aSize?.sort_order ?? 0);
  const bOrder = Number(bSize?.sortOrder ?? bSize?.sort_order ?? 0);
  if (aOrder > 0 && bOrder > 0 && aOrder !== bOrder) {
    return aOrder - bOrder;
  }

  // ২. স্ট্যান্ডার্ড লেটার সাইজ ক্রম (XS, S, M, L, XL, XXL ইত্যাদি)
  const aRank = standardSizeOrder[aClean];
  const bRank = standardSizeOrder[bClean];
  if (aRank !== undefined && bRank !== undefined) {
    return aRank - bRank;
  }
  if (aRank !== undefined) return -1;
  if (bRank !== undefined) return 1;

  // ৩. নিউমেরিক সাইজ (যেমন: 28, 30, 32, 34, 36...)
  const aNum = parseFloat(aClean);
  const bNum = parseFloat(bClean);
  if (!isNaN(aNum) && !isNaN(bNum) && aNum !== bNum) {
    return aNum - bNum;
  }

  // ৪. ডিফল্ট স্ট্রিং তুলনা
  return aClean.localeCompare(bClean, "bn", { numeric: true, sensitivity: "base" });
}

function sortPurchaseItems(items: any[]): any[] {
  if (!items || !items.length) return [];
  return [...items].sort((a: any, b: any) => {
    // ১. পণ্যের নাম (Item / Product name) যদি চালানে একাধিক ভিন্ন পণ্য থাকে
    const nameA = (a.name || a.item?.name || "").trim();
    const nameB = (b.name || b.item?.name || "").trim();
    if (nameA && nameB && nameA !== nameB) {
      const nameCmp = nameA.localeCompare(nameB, "bn", { sensitivity: "base" });
      if (nameCmp !== 0) return nameCmp;
    }

    // ২. কালার অনুযায়ী বর্ণানুক্রমিক সর্ট (Color name)
    const colorA = (a.color?.name || (a.colorId ? getColorName(a.colorId) : "") || a.colorName || "").trim();
    const colorB = (b.color?.name || (b.colorId ? getColorName(b.colorId) : "") || b.colorName || "").trim();
    if (colorA !== colorB) {
      if (!colorA || colorA === "-") return 1;
      if (!colorB || colorB === "-") return -1;
      const colorCmp = colorA.localeCompare(colorB, "bn", { sensitivity: "base" });
      if (colorCmp !== 0) return colorCmp;
    }

    // ৩. একই কালারের একাধিক সাইজ থাকলে পরপর হবে (Size order)
    const sizeObjA = a.size || (a.sizeId ? sizesList.value.find((s: any) => Number(s.id) === Number(a.sizeId)) : null);
    const sizeObjB = b.size || (b.sizeId ? sizesList.value.find((s: any) => Number(s.id) === Number(b.sizeId)) : null);
    const sizeNameA = sizeObjA?.name || (a.sizeId ? getSizeName(a.sizeId) : "") || a.sizeName || "";
    const sizeNameB = sizeObjB?.name || (b.sizeId ? getSizeName(b.sizeId) : "") || b.sizeName || "";

    return compareSizes(sizeObjA, sizeObjB, sizeNameA, sizeNameB);
  });
}

const sortedSelectedPurchaseItems = computed(() => {
  return sortPurchaseItems(selectedPurchase.value?.items || []);
});

function getUnitName(unitId: number | ""): string {
  if (!unitId) return "";
  const u = unitsList.value.find((un) => un.id === Number(unitId));
  return u ? u.name : "";
}

function getBrandName(brandId: number | ""): string {
  if (!brandId) return "-";
  const b = brandsList.value.find((br) => br.id === Number(brandId));
  return b ? b.name : "-";
}

function getSubCategoryName(subCatId: number | ""): string {
  if (!subCatId) return "";
  const sub = subCategoriesList.value.find((s) => Number(s.id) === Number(subCatId));
  return sub ? sub.name : "";
}

function getProductTypeName(productTypeId: number | ""): string {
  if (!productTypeId) return "";
  const pt = productTypesList.value.find((p) => Number(p.id) === Number(productTypeId));
  return pt ? pt.name : "";
}

function getItemDropdownDisplayName(option: any): string {
  if (!option) return "";
  const subType = getItemDropdownSubCategoryAndType(option);
  const brandDesign = getItemDropdownBrandAndDesign(option);
  if (subType && brandDesign) {
    return `${subType}_${brandDesign}`;
  }
  return subType || brandDesign || option.name || "";
}

function getItemDropdownSubCategoryAndType(option: any): string {
  if (!option) return "";
  let sub = (option.subCategory?.name || (option.subCategoryId ? getSubCategoryName(option.subCategoryId) : "") || "").trim();
  let type = (option.productType?.name || (option.productTypeId ? getProductTypeName(option.productTypeId) : "") || "").trim();
  if (type === "-") type = "";

  if (option.name) {
    const parts = option.name.split("_").map((p: string) => p.trim()).filter(Boolean);
    if (!sub && parts.length > 0) {
      sub = parts[0];
    }
    // If type was not found via relation, see if parts has type (e.g. parts[1])
    if (!type && parts.length >= 3) {
      const brand = (option.brand?.name || (option.brandId ? getBrandName(option.brandId) : "") || "").trim();
      // If parts[1] is not the brand and does not start with DGN, it's the type!
      if ((!brand || parts[1].toLowerCase() !== brand.toLowerCase()) && !parts[1].toUpperCase().startsWith("DGN")) {
        type = parts[1];
      }
    }
  }

  if (sub && type) {
    return `${sub}_${type}`;
  }
  return sub || option.name || "";
}

function getItemDropdownBrandAndDesign(option: any): string {
  if (!option) return "";
  let brand = (option.brand?.name || (option.brandId ? getBrandName(option.brandId) : "") || "").trim();
  if (brand === "-") brand = "";

  if (!brand && option.name) {
    const parts = option.name.split("_").map((p: string) => p.trim()).filter(Boolean);
    if (parts.length >= 4) {
      brand = parts[2];
    } else if (parts.length === 3) {
      brand = parts[1];
    }
  }

  const designCode = (option.designCode || "DGN001").trim();

  if (brand && designCode) {
    return `${brand}_${designCode}`;
  } else if (brand) {
    return brand;
  }
  return designCode;
}

function normalizeDigitBn(str: string): string {
  const enToBn: Record<string, string> = {
    '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪',
    '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯'
  };
  return (str || "").replace(/[0-9]/g, (d) => enToBn[d] || d);
}

function normalizeDigitEn(str: string): string {
  const bnToEn: Record<string, string> = {
    '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
    '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9'
  };
  return (str || "").replace(/[০-৯]/g, (d) => bnToEn[d] || d);
}

// মাল্টি-টোকেন ফ্লেক্সিবল পণ্য সার্চ ফিল্টার
function filterItemOption(option: any, label: string, search: string): boolean {
  return filterProductSelectOption(option, label, search, {
    resolveSize: getSizeName,
    resolveColor: getColorName,
    resolveBrand: getBrandName,
    resolveSubCategory: getSubCategoryName,
    resolveProductType: getProductTypeName
  });
}

function getItemCategorySubtitle(itemId: number | ""): string {
  if (!itemId) return "";
  const it = itemsList.value.find((item) => item.id === Number(itemId));
  if (!it) return "";
  const parts = [];
  if (it.category?.name) parts.push(it.category.name);
  if (it.subCategory?.name) parts.push(it.subCategory.name);
  return parts.join(" > ");
}

// Landed Cost calculations
// আইটেমের ডাইনামিক ভ্যাট ও লাইন ক্যালকুলেশন (vatMode এর সাথে সম্পূর্ণ রিঅ্যাক্টিভ)
function getItemPricing(it: PurchaseItemRow | any) {
  const qty = Math.max(1, Number(it.quantity) || 1);
  const unit = Number(it.unitPrice) || 0;
  const vat = Math.max(0, Number(it.vatRate) || 0);

  if (vatMode.value === "incl") {
    // ইউজার ইনপুটকৃত একক মূল্যটি ভ্যাট সহ
    const unitWithVat = unit;
    const totalWithVat = Number((qty * unitWithVat).toFixed(2));
    const unitExclVat = vat > 0 ? Number((unit / (1 + vat / 100)).toFixed(2)) : unit;
    const totalExclVat = Number((qty * unitExclVat).toFixed(2));
    const vatAmount = Number((totalWithVat - totalExclVat).toFixed(2));
    return {
      unitExclVat,
      totalExclVat,
      unitWithVat,
      totalWithVat,
      vatAmount
    };
  } else {
    // ইউজার ইনপুটকৃত একক মূল্যটি ভ্যাট ছাড়া
    const unitExclVat = unit;
    const totalExclVat = Number((qty * unitExclVat).toFixed(2));
    const unitWithVat = Number((unit * (1 + vat / 100)).toFixed(2));
    const totalWithVat = Number((qty * unitWithVat).toFixed(2));
    const vatAmount = Number((totalWithVat - totalExclVat).toFixed(2));
    return {
      unitExclVat,
      totalExclVat,
      unitWithVat,
      totalWithVat,
      vatAmount
    };
  }
}

// Landed Cost calculations
const totalQuantity = computed(() => {
  return form.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
});

const itemsSubtotal = computed(() => {
  return form.items.reduce((sum, item) => sum + getItemPricing(item).totalWithVat, 0);
});

// সরবরাহকারী চালান মূল্য = পণ্যের উপমোট - চালান ডিসকাউন্ট (বিবিধ খরচ ক্রেতা বহন করে, যা সাপ্লায়ারকে দিতে হয় না)
const finalTotalAmount = computed(() => {
  const sub = itemsSubtotal.value;
  const disc = Number(form.discountAmount) || 0;
  const svc = Number(form.serviceCharge) || 0;
  return Math.max(0, sub - disc + svc);
});

// মোট ইনভেন্টরি ব্যয় (ক্রেতার নিজস্ব বিবিধ খরচ সহ প্রকৃত ইনভেন্টরি সম্পদ মূল্য)
const totalLandedCost = computed(() => {
  const bill = finalTotalAmount.value;
  const extra = Number(form.otherExpenses) || 0;
  return Math.max(0, bill + extra);
});

// সরবরাহকারীর বকেয়া (Due) = চালান বিল - পরিশোধিত টাকা
const dueAmount = computed(() => {
  const total = finalTotalAmount.value;
  const paid = Number(form.paidAmount) || 0;
  return Math.max(0, total - paid);
});

// ফরম্যাটিং হেল্পার (পূর্ণসংখ্যা হলে দশমিক ছাড়া, অন্যথায় ২ দশমিক)
function formatMoneyDisplay(val: number): string {
  const num = Number(val) || 0;
  return Number(num.toFixed(2)) % 1 === 0 ? String(Math.round(num)) : num.toFixed(2);
}

// মূল একক ক্রয়মূল্য (ইনপুটকৃত দর)
function getItemUnitPrice(it: PurchaseItemRow): string {
  const unit = it.unitPrice !== undefined && it.unitPrice !== null ? Number(it.unitPrice) : 0;
  return formatMoneyDisplay(unit);
}

// মূল মোট ক্রয়মূল্য (ভ্যাট সহ লাইন টোটাল, vatMode অনুযায়ী সম্পূর্ণ ডাইনামিক)
function getItemTotalPrice(it: PurchaseItemRow): string {
  const p = getItemPricing(it);
  return formatMoneyDisplay(p.totalWithVat);
}

// প্রকৃত একক ও মোট ক্রয়মূল্য (খরচ ও ডিসকাউন্ট সমন্বয়ের পর, vatMode অনুযায়ী সম্পূর্ণ ডাইনামিক)
function getItemEffectiveCosts(it: PurchaseItemRow): { unit: string; total: string } {
  const qty = Math.max(1, Number(it.quantity) || 1);
  const p = getItemPricing(it);
  const lineTotal = p.totalWithVat;
  const sub = itemsSubtotal.value;
  const netExtra = (Number(form.otherExpenses) || 0) + (Number(form.serviceCharge) || 0) - (Number(form.discountAmount) || 0);
  const itemExtra = sub > 0 ? (lineTotal / sub) * netExtra : 0;
  const finalLineCost = Math.max(0, lineTotal + itemExtra);
  const unitCost = finalLineCost / qty;
  return {
    unit: formatMoneyDisplay(unitCost),
    total: formatMoneyDisplay(finalLineCost)
  };
}

// চালানের নিট অতিরিক্ত খরচ (বিবিধ খরচ + সার্ভিস চার্জ - ডিসকাউন্ট)
const netExtraExpenses = computed(() => {
  return (Number(form.otherExpenses) || 0) + (Number(form.serviceCharge) || 0) - (Number(form.discountAmount) || 0);
});

function resetPurchaseFilters() {
  filterBrandId.value = "all";
  filterVendorId.value = "all";
  filterStartDate.value = "";
  filterEndDate.value = "";
  searchQuery.value = "";
  fetchPurchases();
}

// Filtered purchases
const filteredPurchases = computed(() => {
  let list = purchasesList.value || [];

  // 1. Filter by Brand
  if (filterBrandId.value !== "all") {
    const bId = Number(filterBrandId.value);
    list = list.filter((p) => {
      if (p.items && Array.isArray(p.items)) {
        return p.items.some((it: any) => {
          const itemBrandId = it.brandId || it.brand?.id;
          return Number(itemBrandId) === bId;
        });
      }
      return false;
    });
  }

  // 2. Filter by Supplier / Manufacturer
  if (filterVendorId.value !== "all") {
    const [type, idStr] = filterVendorId.value.split(":");
    const targetId = Number(idStr);
    list = list.filter((p) => {
      if (type === "sup") {
        return Number(p.supplierId || p.supplier?.id) === targetId;
      }
      if (type === "mfg") {
        return Number(p.manufacturerId || p.manufacturer?.id) === targetId;
      }
      return true;
    });
  }

  // 3. Filter by Date range
  if (filterStartDate.value) {
    list = list.filter((p) => {
      if (!p.challanDate) return false;
      const cDate = p.challanDate.split("T")[0];
      return cDate >= filterStartDate.value;
    });
  }
  if (filterEndDate.value) {
    list = list.filter((p) => {
      if (!p.challanDate) return false;
      const cDate = p.challanDate.split("T")[0];
      return cDate <= filterEndDate.value;
    });
  }

  // 4. Search Query Filter (চালান নং, সরবরাহকারী, ব্র্যান্ড বা চালানের পণ্য অনুযায়ী সার্চ)
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.trim();
    const qLower = q.toLowerCase();
    list = list.filter((p) => {
      const challanMatch = p.challanNumber && p.challanNumber.toLowerCase().includes(qLower);
      const supplierMatch = p.supplier?.name && p.supplier.name.toLowerCase().includes(qLower);
      const mfgMatch = p.manufacturer?.name && p.manufacturer.name.toLowerCase().includes(qLower);
      const typeMatch = p.challanType?.name && p.challanType.name.toLowerCase().includes(qLower);
      const brandMatch = getPurchaseBrandNames(p).toLowerCase().includes(qLower);
      const itemMatch = p.items && Array.isArray(p.items) && p.items.some((it: any) => matchProductSearch(it, q));
      return challanMatch || supplierMatch || mfgMatch || typeMatch || brandMatch || itemMatch;
    });
  }

  return list;
});

function formatPaymentMethod(m: string | null | undefined): string {
  if (!m) return "—";
  const found = paymentMethodsList.value.find(
    (pm) =>
      (pm.code && String(pm.code).trim().toLowerCase() === String(m).trim().toLowerCase()) ||
      (pm.name && String(pm.name).trim().toLowerCase() === String(m).trim().toLowerCase())
  );
  if (found) {
    return formatPaymentMethodName(found);
  }
  const map: Record<string, string> = {
    cash: "ক্যাশ (Cash)",
    bkash: "বিকাশ",
    nagad: "নগদ (মোবাইল)",
    bank: "ব্যাংক"
  };
  return map[m] || m;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch {
    return String(iso);
  }
}

function getItemBrandName(it: any): string {
  if (!it) return "-";
  return (
    it.brand?.name ||
    brandsList.value.find((b: any) => String(b.id) === String(it.brandId))?.name ||
    it.item?.brand?.name ||
    "-"
  );
}

function getPurchaseBrandNames(purchase: any): string {
  if (!purchase?.items?.length) return "-";
  const brandNames = purchase.items
    .map((it: any) => getItemBrandName(it))
    .filter((name: string) => name && name !== "-");
  const unique = Array.from(new Set(brandNames));
  return unique.length > 0 ? unique.join(", ") : "-";
}

function getItemUnitPriceExclVat(it: any): number {
  if (!it) return 0;
  const direct = Number(it.unitPriceExclVat || 0);
  if (direct > 0) return direct;
  const withVat = Number(it.unitPriceWithVat || it.unitCost || 0);
  const rate = Number(it.vatRate || 0);
  if (withVat > 0) {
    return rate > 0 ? Number((withVat / (1 + rate / 100)).toFixed(2)) : withVat;
  }
  const qty = Math.max(1, Number(it.quantity) || 1);
  const total = Number(it.totalPrice) || 0;
  const unitTotal = total / qty;
  return rate > 0 ? Number((unitTotal / (1 + rate / 100)).toFixed(2)) : Number(unitTotal.toFixed(2));
}

function openDetailsModal(p: any) {
  selectedPurchase.value = p;
  activeView.value = "details";
}

function printChallan() {
  window.print();
}

function onPaidAmountInput() {
  if (Number(form.paidAmount) > 0 && !form.paymentMethod && activePaymentMethods.value.length > 0) {
    form.paymentMethod = activePaymentMethods.value[0].code || activePaymentMethods.value[0].name;
  }
}

function syncFullPaidAmount() {
  const targetAmount = finalTotalAmount.value > 0 ? Number(finalTotalAmount.value.toFixed(2)) : Number(itemsSubtotal.value.toFixed(2));
  if (targetAmount <= 0) {
    showToast("অনুগ্রহ করে প্রথমে চালানে পণ্য যোগ করুন", "warning");
    return;
  }
  form.paidAmount = targetAmount;
  onPaidAmountInput();
  showToast(`পরিশোধিত টাকা ৳ ${toBengaliNumber(targetAmount.toFixed(2))} স্বয়ংক্রিয়ভাবে বসানো হয়েছে`, "success");
}

function editPurchase(p: any) {
  if (!p) return;
  editingPurchaseId.value = p.id;

  // Set partner / vendor
  if (p.manufacturerId) {
    vendorType.value = "manufacturer";
    selectedPartnerId.value = `manufacturer:${p.manufacturerId}`;
    form.manufacturerId = p.manufacturerId;
    form.supplierId = "";
  } else if (p.supplierId) {
    const s = suppliersList.value.find((item: any) => item.id === p.supplierId);
    if (s && s.vendorType) {
      vendorType.value = s.vendorType;
    } else {
      vendorType.value = "supplier";
    }
    selectedPartnerId.value = `supplier:${p.supplierId}`;
    form.supplierId = p.supplierId;
    form.manufacturerId = "";
  }

  form.challanTypeId = p.challanTypeId || "";
  form.challanNumber = p.challanNumber || "";
  form.challanDate = p.challanDate ? p.challanDate.split("T")[0] : todayISO;
  vatMode.value = (p.vatMode || "excl") as "excl" | "incl";
  form.paymentMethod = p.paymentMethod || "cash";
  form.otherExpenses = Number(p.otherExpenses) || 0;
  form.serviceCharge = Number(p.serviceCharge) || 0;
  form.discountAmount = Number(p.discountAmount) || 0;
  form.paidAmount = p.paidAmount !== undefined && p.paidAmount !== null ? Number(p.paidAmount) : "";
  form.notes = p.notes || "";

  // Populate items
  form.items = sortPurchaseItems(p.items || []).map((it: any) => {
    let matchedItemId = it.itemId || "";
    if (it.sizeId) {
      const itBaseName = cleanItemName(it.name || "").trim().toLowerCase();
      const match = itemsList.value.find((item: any) => {
        const itemBaseName = cleanItemName(item.name || "").trim().toLowerCase();
        return (
          Number(item.sizeId || item.size?.id) === Number(it.sizeId) &&
          (itBaseName ? itemBaseName === itemBaseName : true)
        );
      });
      if (match) {
        matchedItemId = match.id;
      }
    }
    const qty = Math.max(1, Number(it.quantity) || 1);
    const savedVatMode = ((p.vatMode || "excl") as string).trim().toLowerCase() === "incl" ? "incl" : "excl";
    const savedUnitExcl = Number(it.unitPriceExclVat ?? 0);
    const savedUnitIncl = Number(it.unitPriceWithVat ?? 0);
    // Preserve the original entered unit price based on the purchase VAT mode.
    // (Frontend/backend interpret unitPrice as VAT-incl when mode=incl, else VAT-excl.)
    const unitPrice = savedVatMode === "incl"
      ? (savedUnitIncl > 0 ? savedUnitIncl : (savedUnitExcl > 0 ? Number((savedUnitExcl * (1 + (Number(it.vatRate) || 0) / 100)).toFixed(2)) : Number(it.unitCost || 0)))
      : (savedUnitExcl > 0 ? savedUnitExcl : (savedUnitIncl > 0 ? savedUnitIncl : Number(it.unitCost || 0)));
    return {
      itemId: matchedItemId,
      categoryId: it.categoryId || "",
      subCategoryId: it.subCategoryId || "",
      brandId: it.brandId || "",
      sizeId: it.sizeId || "",
      colorId: it.colorId || "",
      unitId: it.unitId || "",
      name: it.name || "",
      code: it.code || "",
      quantity: qty,
      unitPrice,
      totalPrice: Number(it.totalPrice) || 0,
      sellingPrice: it.sellingPrice !== undefined && it.sellingPrice !== null ? Number(it.sellingPrice) : "",
      vatRate: Number(it.vatRate) || 0,
      unitPriceExclVat: savedUnitExcl
    };
  });

  resetCurrentItem();
  switchView("form");
}

async function confirmDeletePurchase(p: any) {
  if (!p) return;
  const challanTitle = p.challanNumber ? `চালান নং "${p.challanNumber}"` : "এই ক্রয় চালানটি";
  if (!confirm(`আপনি কি নিশ্চিতভাবে ${challanTitle} মুছে ফেলতে চান?\nএতে পণ্যের স্টক স্বয়ংক্রিয়ভাবে সমন্বয় করা হবে।`)) {
    return;
  }

  try {
    const res = await axios.delete(`/api/inventory/purchases/${p.id}`);
    showToast(res.data?.message || "ক্রয় চালান সফলভাবে মুছে ফেলা হয়েছে", "success");
    if (selectedPurchase.value?.id === p.id) {
      selectedPurchase.value = null;
    }
    await fetchPurchases();
    if (activeView.value === "details") {
      switchView("list");
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || "ক্রয় চালান মুছতে ব্যর্থ হয়েছে", "danger");
  }
}

// Reset form
function resetForm() {
  editingPurchaseId.value = null;
  selectedPartnerId.value = "";
  form.challanNumber = "";
  form.challanDate = todayISO;
  form.supplierId = "";
  form.manufacturerId = "";
  form.paymentMethod = "cash";
  form.otherExpenses = 0;
  form.serviceCharge = 0;
  form.discountAmount = 0;
  form.paidAmount = "";
  form.notes = "";
  form.items = [];
  resetCurrentItem();
}

// API Calls
async function fetchCatalogData() {
  try {
    const [catRes, brandRes, supRes, mfgRes, itemsRes] = await Promise.all([
      axios.get("/api/catalog/master"),
      axios.get("/api/inventory/brands"),
      axios.get("/api/inventory/suppliers"),
      axios.get("/api/inventory/manufacturers"),
      axios.get("/api/inventory/items")
    ]);

    const master = catRes.data?.data || {};
    categoriesList.value = master.categories || [];
    subCategoriesList.value = master.subCategories || [];
    productTypesList.value = master.productTypes || [];
    sizesList.value = master.sizes || [];
    colorsList.value = master.colors || [];
    unitsList.value = master.units || [];
    challanTypesList.value = master.challanTypes || [];
    vendorTypesList.value = master.vendorTypes || [];
    paymentMethodsList.value = master.paymentMethods || [];

    // Auto-select payment method if not selected or invalid
    if (activePaymentMethods.value.length > 0) {
      const currentPmExists = activePaymentMethods.value.some(
        (pm) => (pm.code || pm.name) === form.paymentMethod
      );
      if (!currentPmExists) {
        form.paymentMethod = activePaymentMethods.value[0].code || activePaymentMethods.value[0].name;
      }
    }

    // Auto-select first challan type if available
    if (challanTypesList.value.length > 0 && !form.challanTypeId) {
      form.challanTypeId = challanTypesList.value[0].id;
    }

    // Auto-select vendor type: if Bill of Entry, auto-select exporter; otherwise first active
    if (isBillOfEntry.value) {
      const exporterVal = exporterVendorType.value
        ? exporterVendorType.value.code || exporterVendorType.value.name
        : "রপ্তানিকারক";
      vendorType.value = exporterVal;
    } else if (activeVendorTypes.value.length > 0) {
      const currentExists = activeVendorTypes.value.some(
        (vt) => (vt.code || vt.name) === vendorType.value
      );
      if (!currentExists) {
        vendorType.value = activeVendorTypes.value[0].code || activeVendorTypes.value[0].name;
      }
    }

    brandsList.value = brandRes.data?.data || [];
    suppliersList.value = supRes.data?.data || [];
    manufacturersList.value = mfgRes.data?.data || [];
    itemsList.value = itemsRes.data?.data || [];
  } catch (err) {
    console.error("Error loading master catalog for purchases:", err);
  }
}

async function fetchPurchases() {
  loadingPurchases.value = true;
  try {
    const res = await axios.get("/api/inventory/purchases");
    purchasesList.value = res.data?.data || [];
  } catch (err: any) {
    showToast(err.response?.data?.message || "ক্রয় তালিকা লোড করা যায়নি", "danger");
  } finally {
    loadingPurchases.value = false;
  }
}

async function submitPurchase() {
  // Validate vendor
  if (!form.supplierId && !form.manufacturerId) {
    showToast(`দয়া করে ${selectedVendorTypeName.value} নির্বাচন করুন`, "warning");
    return;
  }

  // Validate line items
  if (form.items.length === 0) {
    showToast("অনুগ্রহ করে চালানে অন্তত একটি পণ্য যোগ করুন", "warning");
    return;
  }

  // Validate paid amount (mandatory)
  if (form.paidAmount === "" || form.paidAmount === null || form.paidAmount === undefined || isNaN(Number(form.paidAmount))) {
    showToast("অনুগ্রহ করে পরিশোধিত টাকার পরিমাণ উল্লেখ করুন", "warning");
    return;
  }

  submitting.value = true;
  try {
    const payload = {
      challanTypeId: form.challanTypeId || null,
      challanNumber: form.challanNumber,
      challanDate: form.challanDate,
      vatMode: vatMode.value,
      supplierId: !isManufacturerVendor.value ? form.supplierId : null,
      manufacturerId: isManufacturerVendor.value ? form.manufacturerId : null,
      paymentMethod: form.paymentMethod || (Number(form.paidAmount) > 0 ? "cash" : "due"),
      otherExpenses: form.otherExpenses,
      serviceCharge: form.serviceCharge,
      discountAmount: form.discountAmount,
      paidAmount: form.paidAmount,
      notes: form.notes,
      items: sortPurchaseItems(form.items).map((row) => {
        const p = getItemPricing(row);
        return {
          itemId: row.itemId ? Number(row.itemId) : null,
          categoryId: row.categoryId ? Number(row.categoryId) : null,
          subCategoryId: row.subCategoryId ? Number(row.subCategoryId) : null,
          brandId: row.brandId || null,
          sizeId: row.sizeId,
          colorId: row.colorId || null,
          unitId: row.unitId || null,
          name: row.name.trim(),
          code: row.code?.trim() || null,
          quantity: row.quantity,
          unitPrice: Number(row.unitPrice) || 0,
          unitPriceExclVat: p.unitExclVat,
          unitPriceWithVat: p.unitWithVat,
          totalPrice: p.totalWithVat,
          sellingPrice: Number(row.sellingPrice) || 0,
          vatRate: Number(row.vatRate) || 0
        };
      })
    };

    if (editingPurchaseId.value) {
      const res = await axios.put(`/api/inventory/purchases/${editingPurchaseId.value}`, payload);
      showToast(res.data?.message || "ক্রয় চালান সফলভাবে আপডেট করা হয়েছে!", "success");
    } else {
      const res = await axios.post("/api/inventory/purchases", payload);
      showToast(res.data?.message || "নতুন ক্রয় চালান সফলভাবে সংরক্ষিত হয়েছে!", "success");
    }
    resetForm();
    await fetchPurchases();
    switchView("list");
  } catch (err: any) {
    showToast(err.response?.data?.message || "ক্রয় চালান সংরক্ষণ করতে ব্যর্থ হয়েছে", "danger");
  } finally {
    submitting.value = false;
  }
}

// ==========================================
// ছবি ও ডকুমেন্টস সংযুক্তি লজিক (Attachment Logic)
// ==========================================
const showAttachmentModal = ref(false);
const selectedAttachmentPurchase = ref<any>(null);
const attachmentDocumentUrl = ref("");
const attachmentItems = ref<any[]>([]);
const uploadingDoc = ref(false);
const savingAttachments = ref(false);
const fullImageUrl = ref("");

// সুপারএডমিন মিডিয়া পলিসি
const mediaUploadMode = ref<"both" | "direct_upload" | "google_drive">("both");
const mediaMaxSizeMb = ref(2);
const attachmentDocTab = ref<"file" | "link">("file");

async function loadMediaConfig() {
  try {
    const res = await axios.get("/api/inventory/media-config");
    const cfg = res.data?.data;
    if (cfg?.uploadMode) {
      mediaUploadMode.value = cfg.uploadMode;
    }
    if (cfg?.maxSizeMb) {
      mediaMaxSizeMb.value = Number(cfg.maxSizeMb) || 2;
    }
  } catch (e) {
    // default both
  }
}

async function openAttachmentModal(p: any) {
  selectedAttachmentPurchase.value = p;
  attachmentDocumentUrl.value = p.documentUrl || "";
  attachmentItems.value = (p.items || []).map((it: any) => ({
    purchaseItemId: it.id,
    itemId: it.itemId || it.item?.id,
    name: it.name,
    code: it.code || it.item?.code || "",
    brandName: it.brand?.name || it.brandName || "",
    sizeName: it.size?.name || it.sizeName || "",
    colorName: it.color?.name || it.colorName || "",
    quantity: it.quantity,
    imageUrl: it.item?.imageUrl || it.imageUrl || "",
    uploading: false
  }));
  showAttachmentModal.value = true;
  await loadMediaConfig();
  if (mediaUploadMode.value === "google_drive") {
    attachmentDocTab.value = "link";
  } else if (mediaUploadMode.value === "direct_upload") {
    attachmentDocTab.value = "file";
  } else {
    attachmentDocTab.value = isGoogleDriveLink(attachmentDocumentUrl.value) ? "link" : "file";
  }
}

function closeAttachmentModal() {
  showAttachmentModal.value = false;
  selectedAttachmentPurchase.value = null;
  attachmentDocumentUrl.value = "";
  attachmentItems.value = [];
}

function isGoogleDriveLink(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes("drive.google.com") || url.includes("docs.google.com");
}

function resolveImageUrl(url: string | null | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (isGoogleDriveLink(trimmed)) {
    const matchId = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
    if (matchId && matchId[1]) {
      return `https://lh3.googleusercontent.com/d/${matchId[1]}`;
    }
  }
  return trimmed;
}

function previewFullImage(url: string | null | undefined) {
  if (!url) return;
  fullImageUrl.value = url;
}

async function handleFileUpload(e: Event, target: "document") {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploadingDoc.value = true;
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await axios.post("/api/inventory/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    if (res.data?.data?.url) {
      attachmentDocumentUrl.value = res.data.data.url;
      showToast("চালান কপি ফাইল সফলভাবে আপলোড হয়েছে", "success");
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || "ফাইল আপলোড ব্যর্থ হয়েছে", "danger");
  } finally {
    uploadingDoc.value = false;
    input.value = "";
  }
}

async function handleItemFileUpload(e: Event, it: any) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  it.uploading = true;
  try {
    const formData = new FormData();
    formData.append("file", file);
    const res = await axios.post("/api/inventory/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    if (res.data?.data?.url) {
      it.imageUrl = res.data.data.url;
      showToast("পণ্যের ছবি সফলভাবে আপলোড হয়েছে", "success");
    }
  } catch (err: any) {
    showToast(err.response?.data?.message || "ছবি আপলোড ব্যর্থ হয়েছে", "danger");
  } finally {
    it.uploading = false;
    input.value = "";
  }
}

async function saveAttachments() {
  if (!selectedAttachmentPurchase.value) return;
  savingAttachments.value = true;
  try {
    const pId = selectedAttachmentPurchase.value.id;
    await axios.put(`/api/inventory/purchases/${pId}/attachments`, {
      documentUrl: attachmentDocumentUrl.value,
      itemImages: attachmentItems.value.map((it: any) => ({
        itemId: it.itemId,
        imageUrl: it.imageUrl
      }))
    });

    // Update in local state
    selectedAttachmentPurchase.value.documentUrl = attachmentDocumentUrl.value;
    const found = purchasesList.value.find((p) => p.id === pId);
    if (found) {
      found.documentUrl = attachmentDocumentUrl.value;
      if (Array.isArray(found.items)) {
        for (const fItem of found.items) {
          const match = attachmentItems.value.find((a: any) => a.itemId === (fItem.itemId || fItem.item?.id));
          if (match && fItem.item) {
            fItem.item.imageUrl = match.imageUrl;
          }
        }
      }
    }

    showToast("ছবি ও ডকুমেন্টস সফলভাবে সংযুক্ত হয়েছে", "success");
    closeAttachmentModal();
    fetchPurchases();
  } catch (err: any) {
    showToast(err.response?.data?.message || "সংযুক্তি সংরক্ষণ করতে ব্যর্থ হয়েছে", "danger");
  } finally {
    savingAttachments.value = false;
  }
}

let cleanupCatalogSync: (() => void) | null = null;

onMounted(async () => {
  window.addEventListener("click", handleGlobalClick);
  loadMediaConfig();
  await Promise.all([fetchCatalogData(), fetchPurchases()]);

  // Realtime cross-tab and websocket auto-synchronization without page reload
  cleanupCatalogSync = onCatalogUpdated(async (entity) => {
    await fetchCatalogData();
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("click", handleGlobalClick);
  if (cleanupCatalogSync) {
    cleanupCatalogSync();
    cleanupCatalogSync = null;
  }
});
</script>

<style scoped>
.purchases-page {
  font-family: inherit;
}

.purchase-table-row {
  cursor: pointer;
  transition: background-color 0.15s ease-in-out;
}

.purchase-table-row:hover {
  background-color: rgba(13, 110, 253, 0.05) !important;
}

.purchases-list-table-responsive {
  min-height: 250px;
}

.purchases-list-table th,
.purchases-list-table td {
  font-size: 0.85rem;
}

.purchase-form-card {
  border-top: 3px solid #0d6efd !important;
}

.line-items-table th {
  font-weight: 600;
  vertical-align: middle;
}

.frozen-input {
  background-color: var(--app-hover, #f8f9fa) !important;
  color: var(--app-text-muted, #6c757d) !important;
  opacity: 0.85;
  cursor: not-allowed;
}

.summary-line {
  font-size: 0.88rem;
}

/* Product 1-Row layout */
.product-single-row {
  width: 100%;
}

.product-single-row .form-label {
  font-size: 0.76rem;
  margin-bottom: 2px;
}

.product-single-row .form-control,
.product-single-row .form-select {
  font-size: 0.82rem;
  height: 31px;
}

.col-item-name {
  flex: 3.5 1 180px;
  min-width: 140px;
}

.col-item-brand {
  flex: 1.6 1 110px;
  min-width: 95px;
}

.col-item-size {
  flex: 0.9 1 60px;
  min-width: 50px;
}

.col-item-color {
  flex: 1 1 70px;
  min-width: 65px;
}

.col-item-qty {
  flex: 0.9 1 60px;
  min-width: 50px;
}

.col-item-unit {
  flex: 0.9 1 60px;
  min-width: 55px;
}

.col-item-unit-price {
  flex: 1.2 1 85px;
  min-width: 75px;
}

.col-item-mrp {
  flex: 0.6 0 65px;
  min-width: 58px;
  max-width: 70px;
}

.col-item-vat {
  flex: 0.8 1 55px;
  min-width: 45px;
}

.col-item-action {
  flex: 0 0 auto;
  min-width: 70px;
}

.selected-item-clean-display {
  pointer-events: none;
  background-color: var(--bs-body-bg, #ffffff);
  color: var(--bs-body-color, #212529);
  border-radius: 0.25rem;
  font-size: 0.82rem;
  padding-left: 0.4rem;
  padding-right: 0.4rem;
  margin: 1px;
  width: calc(100% - 2px) !important;
  height: calc(100% - 2px) !important;
  z-index: 2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Remove all arrow buttons inside fields */
select,
.form-select {
  background-image: none !important;
  -webkit-appearance: none !important;
  -moz-appearance: none !important;
  appearance: none !important;
  padding-right: 0.5rem !important;
}

input[type="number"]::-webkit-outer-spin-button,
input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none !important;
  margin: 0 !important;
}

input[type="number"] {
  -moz-appearance: textfield !important;
  appearance: textfield !important;
}

.filter-reset-btn {
  height: 31px;
  width: 32px;
}

.spin-icon {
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
  .purchases-page > .d-flex.mb-3,
  .toast-container,
  .purchase-form-card,
  .card-footer,
  .btn {
    display: none !important;
  }
  .card {
    border: none !important;
    box-shadow: none !important;
  }
}
</style>
