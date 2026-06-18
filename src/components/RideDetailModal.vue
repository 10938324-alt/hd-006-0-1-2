<template>
  <teleport to="body">
    <div class="modal-backdrop" @click.self="$emit('close')">
      <article class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="ride-detail-title">
        <header class="modal-header">
          <div>
            <span class="status" :data-status="ride.status">{{ ride.status }}</span>
            <h2 id="ride-detail-title">{{ ride.origin }} → {{ ride.destination }}</h2>
          </div>
          <button class="icon-button" type="button" aria-label="关闭" @click="$emit('close')">×</button>
        </header>

        <div class="detail-layout">
          <section>
            <h3>出行信息</h3>
            <dl class="detail-list">
              <div>
                <dt>出发时间</dt>
                <dd>{{ formatDateTime(ride.departureTime) }}</dd>
              </div>
              <div>
                <dt>{{ seatModeLabel }}</dt>
                <dd>
                  {{ ride.seatCount }} 人
                  <span v-if="ride.remainingSeat !== undefined" class="remaining-seat">
                    （剩余 {{ ride.remainingSeat }} 座）
                  </span>
                </dd>
              </div>
              <div>
                <dt>费用</dt>
                <dd>{{ ride.costNote }}</dd>
              </div>
              <div>
                <dt>携带限制</dt>
                <dd>{{ carryText }}</dd>
              </div>
              <div>
                <dt>途经站点</dt>
                <dd>{{ ride.stops.length ? ride.stops.join(' / ') : '无固定途经站' }}</dd>
              </div>
              <div>
                <dt>联系方式</dt>
                <dd>{{ ride.contact }}</dd>
              </div>
            </dl>

            <div class="tag-row detail-tags">
              <span v-for="tag in ride.tags" :key="tag">{{ tag }}</span>
            </div>

            <p class="notes">{{ ride.notes || '发布者暂未填写补充说明。' }}</p>
          </section>

          <aside class="profile-box">
            <h3>{{ ride.publisherName }}</h3>
            <div class="credit-number">{{ profile.creditScore }}</div>
            <p>信誉分 · {{ profile.tripCount }} 次出行 · {{ profile.positiveRate }}% 好评</p>

            <label>
              <span>标记状态</span>
              <select :value="ride.status" @change="$emit('status-change', ride.id, $event.target.value)">
                <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
              </select>
            </label>
          </aside>
        </div>

        <section class="apply-section">
          <div class="section-heading">
            <div>
              <p class="eyebrow">报名申请</p>
              <h3>{{ ride.seatMode === 'available' ? '我要搭车' : '我可以带' }}</h3>
            </div>
          </div>

          <div v-if="myApplicationForThisRide" class="application-status-card" :data-status="myApplicationForThisRide.status">
            <div class="application-status-header">
              <span class="app-status-badge">{{ myApplicationForThisRide.status }}</span>
              <span class="app-time">提交于 {{ formatDateTime(myApplicationForThisRide.createdAt) }}</span>
            </div>
            <p class="app-message">{{ myApplicationForThisRide.message }}</p>
            <div v-if="myApplicationForThisRide.status === '已拒绝' && myApplicationForThisRide.rejectReason" class="reject-reason">
              <strong>拒绝理由：</strong>{{ myApplicationForThisRide.rejectReason }}
            </div>
            <div v-if="myApplicationForThisRide.status === '已通过'" class="approved-contact">
              <strong>发布者联系方式：</strong>{{ ride.contact }}
            </div>
          </div>

          <form v-else class="apply-form" @submit.prevent="submitApply">
            <div class="form-grid">
              <label>
                <span>你的称呼</span>
                <input v-model="applyForm.applicantName" required placeholder="如 小明" />
              </label>
              <label>
                <span>联系方式</span>
                <input v-model="applyForm.applicantContact" required placeholder="微信/手机号" />
              </label>
            </div>
            <label>
              <span>简短说明</span>
              <textarea v-model="applyForm.message" rows="3" required placeholder="几个人、上车点、行李情况等"></textarea>
            </label>
            <button class="primary-button" type="submit" :disabled="ride.status !== '招募中'">
              {{ ride.status === '招募中' ? '提交报名申请' : '当前不可报名' }}
            </button>
          </form>
        </section>

        <section class="review-section">
          <div class="section-heading">
            <div>
              <p class="eyebrow">互评</p>
              <h3>拼车评价</h3>
            </div>
          </div>

          <form class="review-form" @submit.prevent="submitReview">
            <input v-model="review.reviewerName" required placeholder="你的称呼" />
            <select v-model.number="review.rating">
              <option v-for="rating in [5, 4, 3, 2, 1]" :key="rating" :value="rating">
                {{ rating }} 星
              </option>
            </select>
            <input v-model="review.text" required placeholder="写下本次同行体验" />
            <button class="primary-button" type="submit">提交评价</button>
          </form>

          <div v-if="ride.reviews.length" class="review-list">
            <article v-for="item in ride.reviews" :key="item.id">
              <strong>{{ item.reviewerName }} · {{ item.rating }} 星</strong>
              <p>{{ item.text }}</p>
            </article>
          </div>
          <p v-else class="empty-small">暂无评价，完成同行后可以留下反馈。</p>
        </section>
      </article>
    </div>
  </teleport>
</template>

<script setup>
import { computed, reactive } from 'vue';
import { formatDateTime } from '../utils/date';

const props = defineProps({
  ride: {
    type: Object,
    required: true,
  },
  profile: {
    type: Object,
    required: true,
  },
  applications: {
    type: Array,
    default: () => [],
  },
  currentApplicant: {
    type: Object,
    default: null,
  },
});

const emit = defineEmits(['close', 'status-change', 'review', 'apply']);

const statuses = ['招募中', '已满员', '已出发', '已完成'];
const review = reactive({
  reviewerName: '',
  rating: 5,
  text: '',
});

const applyForm = reactive({
  applicantName: '',
  applicantContact: '',
  message: '',
});

const seatModeLabel = computed(() => (
  props.ride.seatMode === 'available' ? '可载人数' : '需乘车人数'
));

const carryText = computed(() => [
  props.ride.petAllowed ? '允许宠物' : '不允许宠物',
  props.ride.luggageAllowed ? '可带大件行李' : '不带大件行李',
].join('，'));

const myApplicationForThisRide = computed(() => {
  if (!props.currentApplicant?.id) return null;
  return props.applications.find(
    (app) => app.rideId === props.ride.id && app.applicantId === props.currentApplicant.id
  );
});

function submitReview() {
  emit('review', props.ride.id, { ...review });
  review.reviewerName = '';
  review.rating = 5;
  review.text = '';
}

function submitApply() {
  emit('apply', props.ride.id, { ...applyForm });
  applyForm.applicantName = '';
  applyForm.applicantContact = '';
  applyForm.message = '';
}
</script>
