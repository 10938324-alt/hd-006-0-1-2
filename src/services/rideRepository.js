import { APPLICATION_STATUS, defaultState } from './seedData';
import { loadState, saveState } from './storage';
import { getAverageRating, getCreditScore, getPositiveRate, getRankingScore } from '../utils/scoring';

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function countApprovedByRide(applications, rideId) {
  return applications.filter(
    (app) => app.rideId === rideId && app.status === APPLICATION_STATUS.APPROVED
  ).length;
}

function refreshRideSeatStatus(rides, applications) {
  return rides.map((ride) => {
    const approvedCount = countApprovedByRide(applications, ride.id);
    const remaining = Math.max(0, ride.seatCount - approvedCount);
    let status = ride.status;

    if (remaining <= 0 && ride.status === '招募中') {
      status = '已满员';
    } else if (remaining > 0 && ride.status === '已满员') {
      status = '招募中';
    }

    return { ...ride, remainingSeat: remaining, status };
  });
}

export function createRideRepository() {
  let state = loadState(defaultState);
  state = {
    ...state,
    rides: refreshRideSeatStatus(state.rides, state.applications),
  };
  saveState(state);

  function persist(nextState) {
    state = nextState;
    saveState(state);
    return state;
  }

  function getState() {
    return state;
  }

  function addRide(payload) {
    const publisherId = createId('user');
    const ride = {
      id: createId('ride'),
      publisherId,
      publisherName: payload.publisherName.trim(),
      origin: payload.origin.trim(),
      destination: payload.destination.trim(),
      departureTime: payload.departureTime,
      seatMode: payload.seatMode,
      seatCount: Number(payload.seatCount),
      costNote: payload.costNote.trim(),
      petAllowed: payload.petAllowed,
      luggageAllowed: payload.luggageAllowed,
      stops: payload.stops,
      contact: payload.contact.trim(),
      tags: payload.tags,
      status: '招募中',
      notes: payload.notes.trim(),
      reviews: [],
      createdAt: new Date().toISOString(),
    };

    return persist({
      ...state,
      rides: [ride, ...state.rides],
    });
  }

  function updateRideStatus(rideId, status) {
    return persist({
      ...state,
      rides: state.rides.map((ride) => (
        ride.id === rideId ? { ...ride, status } : ride
      )),
    });
  }

  function addReview(rideId, review) {
    return persist({
      ...state,
      rides: state.rides.map((ride) => {
        if (ride.id !== rideId) return ride;

        return {
          ...ride,
          reviews: [
            {
              id: createId('review'),
              reviewerName: review.reviewerName.trim(),
              targetUserId: ride.publisherId,
              rating: Number(review.rating),
              text: review.text.trim(),
              createdAt: new Date().toISOString(),
            },
            ...ride.reviews,
          ],
        };
      }),
    });
  }

  function getProfiles(rides = state.rides) {
    const profiles = new Map();

    rides.forEach((ride) => {
      if (!profiles.has(ride.publisherId)) {
        profiles.set(ride.publisherId, {
          id: ride.publisherId,
          name: ride.publisherName,
          tripCount: 0,
          reviews: [],
        });
      }

      const profile = profiles.get(ride.publisherId);
      profile.tripCount += ['已出发', '已完成'].includes(ride.status) ? 1 : 0;
      profile.reviews.push(...ride.reviews);
    });

    return Array.from(profiles.values()).map((profile) => ({
      ...profile,
      averageRating: getAverageRating(profile.reviews),
      positiveRate: getPositiveRate(profile.reviews),
      creditScore: getCreditScore(profile),
      rankingScore: getRankingScore(profile),
    }));
  }

  function submitApplication(rideId, payload) {
    const ride = state.rides.find((r) => r.id === rideId);
    if (!ride) return state;

    const application = {
      id: createId('app'),
      rideId,
      publisherId: ride.publisherId,
      applicantId: createId('user'),
      applicantName: payload.applicantName.trim(),
      applicantContact: payload.applicantContact.trim(),
      message: payload.message.trim(),
      status: APPLICATION_STATUS.PENDING,
      rejectReason: '',
      createdAt: new Date().toISOString(),
      reviewedAt: null,
    };

    return persist({
      ...state,
      applications: [application, ...state.applications],
    });
  }

  function approveApplication(applicationId) {
    const application = state.applications.find((app) => app.id === applicationId);
    if (!application) return { ok: false, reason: '申请不存在' };

    const ride = state.rides.find((r) => r.id === application.rideId);
    if (!ride) return { ok: false, reason: '拼车不存在' };

    const approvedCount = countApprovedByRide(state.applications, ride.id);
    if (approvedCount >= ride.seatCount) {
      return { ok: false, reason: '该拼车已无剩余座位，无法通过此申请' };
    }

    const nextApplications = state.applications.map((app) =>
      app.id === applicationId
        ? {
            ...app,
            status: APPLICATION_STATUS.APPROVED,
            reviewedAt: new Date().toISOString(),
          }
        : app
    );

    const nextRides = refreshRideSeatStatus(state.rides, nextApplications);

    return { ok: true, state: persist({ ...state, applications: nextApplications, rides: nextRides }) };
  }

  function rejectApplication(applicationId, reason) {
    const nextApplications = state.applications.map((app) =>
      app.id === applicationId
        ? {
            ...app,
            status: APPLICATION_STATUS.REJECTED,
            rejectReason: reason.trim(),
            reviewedAt: new Date().toISOString(),
          }
        : app
    );

    const nextRides = refreshRideSeatStatus(state.rides, nextApplications);

    return persist({
      ...state,
      applications: nextApplications,
      rides: nextRides,
    });
  }

  function getApplicationsByRideId(rideId) {
    return state.applications.filter((app) => app.rideId === rideId);
  }

  function getApplicationsByPublisherId(publisherId) {
    return state.applications.filter((app) => app.publisherId === publisherId);
  }

  function getApplicationsByApplicantId(applicantId) {
    return state.applications.filter((app) => app.applicantId === applicantId);
  }

  return {
    getState,
    addRide,
    addReview,
    updateRideStatus,
    getProfiles,
    submitApplication,
    approveApplication,
    rejectApplication,
    getApplicationsByRideId,
    getApplicationsByPublisherId,
    getApplicationsByApplicantId,
  };
}
