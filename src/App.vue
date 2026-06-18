<template>
  <main class="app-shell">
    <section class="hero">
      <div>
        <p class="eyebrow">活动拼车出行搭子信息板</p>
        <h1>找到同一目的地的顺路搭子</h1>
        <p>
          发布或查找音乐节、马拉松、露营、展会等活动拼车信息，出发地、费用、途经站点和联系方式一屏看清。
        </p>
      </div>
      <StatsStrip :rides="rides" />
    </section>

    <div class="workspace">
      <aside class="sidebar">
        <RideForm @submit="handleAddRide" />
        <ApplicationManager
          :applications="publisherApplications"
          :rides="rides"
          :publisher-name="currentPublisher"
          :approve-error="approveError"
          @approve="handleApprove"
          @reject="handleReject"
          @set-publisher="handleSetPublisher"
          @clear-approve-error="clearApproveError"
        />
        <MyApplications
          :applications="myApplications"
          :rides="rides"
          :current-applicant="currentApplicant"
        />
        <LeaderboardPanel :profiles="leaderboard" />
      </aside>

      <section class="board-area">
        <RideFilters :filters="filters" />

        <div class="board-header">
          <div>
            <p class="eyebrow">拼车列表</p>
            <h2>{{ filteredRides.length }} 条匹配信息</h2>
          </div>
        </div>

        <div v-if="filteredRides.length" class="ride-grid">
          <RideCard
            v-for="ride in filteredRides"
            :key="ride.id"
            :ride="ride"
            :profile="getProfile(ride.publisherId)"
            @select="selectedRideId = ride.id"
          />
        </div>

        <section v-else class="empty-state">
          <h2>暂未找到匹配拼车</h2>
          <p>换个目的地关键词、日期或活动标签再试试。</p>
        </section>
      </section>
    </div>

    <RideDetailModal
      v-if="selectedRide"
      :ride="selectedRide"
      :profile="getProfile(selectedRide.publisherId)"
      :applications="applications"
      :current-applicant="currentApplicant"
      @close="selectedRideId = ''"
      @review="handleAddReview"
      @status-change="handleStatusChange"
      @apply="handleSubmitApplication"
    />
  </main>
</template>

<script setup>
import { computed, ref } from 'vue';
import ApplicationManager from './components/ApplicationManager.vue';
import LeaderboardPanel from './components/LeaderboardPanel.vue';
import MyApplications from './components/MyApplications.vue';
import RideCard from './components/RideCard.vue';
import RideDetailModal from './components/RideDetailModal.vue';
import RideFilters from './components/RideFilters.vue';
import RideForm from './components/RideForm.vue';
import StatsStrip from './components/StatsStrip.vue';
import { useRideBoard } from './composables/useRideBoard';

const {
  filters,
  rides,
  applications,
  filteredRides,
  profiles,
  leaderboard,
  currentApplicant,
  myApplications,
  approveError,
  addRide,
  addReview,
  updateRideStatus,
  submitApplication,
  approveApplication,
  clearApproveError,
  rejectApplication,
} = useRideBoard();

const selectedRideId = ref('');
const selectedRide = computed(() => rides.value.find((ride) => ride.id === selectedRideId.value));

const currentPublisher = ref('');
const publisherApplications = computed(() => {
  if (!currentPublisher.value) return [];
  const publisherRides = rides.value.filter(
    (ride) => ride.publisherName === currentPublisher.value
  );
  const publisherIds = publisherRides.map((r) => r.publisherId);
  return applications.value.filter((app) => publisherIds.includes(app.publisherId));
});

function getProfile(profileId) {
  return profiles.value.find((profile) => profile.id === profileId) ?? {
    id: profileId,
    name: '匿名用户',
    tripCount: 0,
    reviews: [],
    averageRating: 5,
    positiveRate: 100,
    creditScore: 80,
  };
}

function handleAddRide(payload) {
  addRide(payload);
}

function handleAddReview(rideId, review) {
  addReview(rideId, review);
}

function handleStatusChange(rideId, status) {
  updateRideStatus(rideId, status);
}

function handleSubmitApplication(rideId, form) {
  submitApplication(rideId, form);
}

function handleSetPublisher(name) {
  currentPublisher.value = name;
}

function handleApprove(appId) {
  approveApplication(appId);
}

function handleReject(appId, reason) {
  rejectApplication(appId, reason);
}
</script>
