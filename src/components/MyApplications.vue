<template>
  <div class="panel my-applications">
    <div class="section-heading">
      <div>
        <p class="eyebrow">我的申请</p>
        <h2>报名记录</h2>
      </div>
    </div>

    <div v-if="!currentApplicant" class="applicant-hint">
      <p>在拼车详情页提交报名申请后，可在这里查看申请状态。</p>
    </div>

    <div v-else-if="!applications.length" class="empty-small">
      暂无报名记录，去拼车列表提交申请吧。
    </div>

    <div v-else class="application-list">
      <article
        v-for="app in applications"
        :key="app.id"
        class="application-item"
        :data-status="app.status"
      >
        <div class="app-item-header">
          <div>
            <span class="app-status-badge" :data-status="app.status">{{ app.status }}</span>
            <span class="app-ride-title">{{ getRideTitle(app.rideId) }}</span>
          </div>
          <span class="app-time">{{ formatDateTime(app.createdAt) }}</span>
        </div>

        <p class="app-message">{{ app.message }}</p>

        <div v-if="app.status === '已拒绝' && app.rejectReason" class="reject-reason">
          <strong>拒绝理由：</strong>{{ app.rejectReason }}
        </div>

        <div v-if="app.status === '已通过'" class="approved-contact">
          <strong>发布者联系方式：</strong>{{ getRideContact(app.rideId) }}
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { formatDateTime } from '../utils/date';

const props = defineProps({
  applications: {
    type: Array,
    default: () => [],
  },
  rides: {
    type: Array,
    default: () => [],
  },
  currentApplicant: {
    type: Object,
    default: null,
  },
});

function getRideTitle(rideId) {
  const ride = props.rides.find((r) => r.id === rideId);
  return ride ? `${ride.origin} → ${ride.destination}` : '未知拼车';
}

function getRideContact(rideId) {
  const ride = props.rides.find((r) => r.id === rideId);
  return ride ? ride.contact : '';
}
</script>
