import { computed, reactive, ref } from 'vue';
import { createRideRepository } from '../services/rideRepository';
import { isSameDate } from '../utils/date';

const repository = createRideRepository();
const APPLICANT_KEY = 'ride-buddy-board:applicant';

function loadApplicant() {
  try {
    const raw = localStorage.getItem(APPLICANT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveApplicant(applicant) {
  localStorage.setItem(APPLICANT_KEY, JSON.stringify(applicant));
}

export function useRideBoard() {
  const state = ref(repository.getState());
  const filters = reactive({
    keyword: '',
    date: '',
    tag: '',
  });

  const currentApplicant = ref(loadApplicant());

  const rides = computed(() => state.value.rides);
  const applications = computed(() => state.value.applications || []);

  const filteredRides = computed(() => {
    const keyword = filters.keyword.trim().toLowerCase();

    return rides.value.filter((ride) => {
      const matchesKeyword = !keyword
        || ride.destination.toLowerCase().includes(keyword)
        || ride.origin.toLowerCase().includes(keyword);
      const matchesDate = isSameDate(ride.departureTime, filters.date);
      const matchesTag = !filters.tag || ride.tags.includes(filters.tag);

      return matchesKeyword && matchesDate && matchesTag;
    });
  });

  const profiles = computed(() => repository.getProfiles(rides.value));

  const leaderboard = computed(() => (
    [...profiles.value]
      .sort((first, second) => second.rankingScore - first.rankingScore)
      .slice(0, 5)
  ));

  const myApplications = computed(() => {
    if (!currentApplicant.value?.id) return [];
    return repository.getApplicationsByApplicantId(currentApplicant.value.id);
  });

  function refresh(nextState) {
    state.value = nextState;
  }

  function setCurrentApplicant(applicant) {
    currentApplicant.value = applicant;
    saveApplicant(applicant);
  }

  const approveError = ref('');

  function handleApprove(applicationId) {
    const result = repository.approveApplication(applicationId);
    if (result.ok) {
      refresh(result.state);
      approveError.value = '';
    } else {
      approveError.value = result.reason;
    }
  }

  function clearApproveError() {
    approveError.value = '';
  }

  return {
    filters,
    rides,
    applications,
    filteredRides,
    profiles,
    leaderboard,
    currentApplicant,
    myApplications,
    approveError,
    setCurrentApplicant,
    addRide: (payload) => refresh(repository.addRide(payload)),
    addReview: (rideId, review) => refresh(repository.addReview(rideId, review)),
    updateRideStatus: (rideId, status) => refresh(repository.updateRideStatus(rideId, status)),
    submitApplication: (rideId, payload) => {
      const nextState = repository.submitApplication(rideId, payload);
      const app = nextState.applications.find((a) => a.rideId === rideId && a.applicantName === payload.applicantName);
      if (app) {
        setCurrentApplicant({ id: app.applicantId, name: app.applicantName });
      }
      refresh(nextState);
    },
    approveApplication: handleApprove,
    clearApproveError,
    rejectApplication: (applicationId, reason) => refresh(repository.rejectApplication(applicationId, reason)),
    getApplicationsByRideId: (rideId) => repository.getApplicationsByRideId(rideId),
    getApplicationsByPublisherId: (publisherId) => repository.getApplicationsByPublisherId(publisherId),
  };
}
