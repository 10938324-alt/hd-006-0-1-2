<template>
  <div class="panel application-manager">
    <div class="section-heading">
      <div>
        <p class="eyebrow">申请管理</p>
        <h2>我的发布申请</h2>
      </div>
      <span class="counter">{{ pendingCount }} 条待审核</span>
    </div>

    <div v-if="!publisherName" class="publisher-setup">
      <label>
        <span>输入你的发布者称呼，查看你发布的拼车收到的申请</span>
        <input v-model="inputName" placeholder="如 陈路" />
      </label>
      <button class="primary-button" type="button" @click="setPublisher" :disabled="!inputName.trim()">
        查看我的申请
      </button>
    </div>

    <div v-else class="publisher-info">
      <span>以发布者身份查看：<strong>{{ publisherName }}</strong></span>
      <button class="ghost-button" type="button" @click="clearPublisher">切换</button>
    </div>

    <div v-if="publisherName && !applications.length" class="empty-small">
      暂无收到的申请。
    </div>

    <div v-if="approveError" class="approve-error-banner">
      <span>{{ approveError }}</span>
      <button class="ghost-button error-dismiss-btn" type="button" @click="dismissError">知道了</button>
    </div>

    <div v-if="publisherName && applications.length" class="application-list">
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

        <div class="app-applicant">
          <strong>{{ app.applicantName }}</strong>
          <span class="app-contact">{{ app.applicantContact }}</span>
        </div>

        <p class="app-message">{{ app.message }}</p>

        <div v-if="app.status === '已拒绝' && app.rejectReason" class="reject-reason">
          <strong>拒绝理由：</strong>{{ app.rejectReason }}
        </div>

        <div v-if="app.status === '待审核'" class="app-actions">
          <button class="primary-button approve-btn" type="button" @click="handleApprove(app.id)">
            通过
          </button>
          <button class="ghost-button reject-btn" type="button" @click="openRejectDialog(app.id)">
            拒绝
          </button>
        </div>
      </article>
    </div>

    <teleport to="body">
      <div v-if="rejectDialogVisible" class="modal-backdrop" @click.self="closeRejectDialog">
        <div class="modal-panel reject-dialog">
          <h3>拒绝申请</h3>
          <label>
            <span>拒绝理由</span>
            <textarea v-model="rejectReason" rows="3" placeholder="请填写拒绝理由"></textarea>
          </label>
          <div class="dialog-actions">
            <button class="ghost-button" type="button" @click="closeRejectDialog">取消</button>
            <button class="primary-button" type="button" @click="confirmReject" :disabled="!rejectReason.trim()">
              确认拒绝
            </button>
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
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
  publisherName: {
    type: String,
    default: '',
  },
  approveError: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['approve', 'reject', 'set-publisher', 'clear-approve-error']);

const inputName = ref('');
const rejectDialogVisible = ref(false);
const rejectReason = ref('');
const rejectingAppId = ref('');

const pendingCount = computed(() =>
  props.applications.filter((app) => app.status === '待审核').length
);

function getRideTitle(rideId) {
  const ride = props.rides.find((r) => r.id === rideId);
  return ride ? `${ride.origin} → ${ride.destination}` : '未知拼车';
}

function setPublisher() {
  if (!inputName.value.trim()) return;
  emit('set-publisher', inputName.value.trim());
}

function clearPublisher() {
  inputName.value = '';
  emit('set-publisher', '');
}

function handleApprove(appId) {
  emit('approve', appId);
}

function dismissError() {
  emit('clear-approve-error');
}

function openRejectDialog(appId) {
  rejectingAppId.value = appId;
  rejectReason.value = '';
  rejectDialogVisible.value = true;
}

function closeRejectDialog() {
  rejectDialogVisible.value = false;
  rejectReason.value = '';
  rejectingAppId.value = '';
}

function confirmReject() {
  if (!rejectReason.value.trim()) return;
  emit('reject', rejectingAppId.value, rejectReason.value.trim());
  closeRejectDialog();
}
</script>
