import { api } from "../lib/http.js";


export const searchAvailability = (body) => api.post("/availability/search", body);
export const categoryCapacity = (params) => api.get("/availability/capacity", params);
export const checkVehicle = (vehicleId, params) => api.get(`/availability/check/${vehicleId}`, params);


export const bookingQuote = (body) => api.post("/bookings/quote", body);
export const listBookings = (params) => api.get("/bookings", params);
export const getBooking = (id) => api.get(`/bookings/${id}`);
export const createBooking = (body) => api.post("/bookings", body);
export const assignBookingVehicle = (id, body) => api.patch(`/bookings/${id}/assign-vehicle`, body);
export const cancelBooking = (id, body) => api.post(`/bookings/${id}/cancel`, body);


export const listContracts = (params) => api.get("/contracts", params);
export const getContract = (id) => api.get(`/contracts/${id}`);
export const createContract = (body) => api.post("/contracts", body);
export const handover = (id, body) => api.post(`/contracts/${id}/handover`, body);
export const addCharge = (id, body) => api.post(`/contracts/${id}/charge`, body);
export const extendRental = (id, body) => api.post(`/contracts/${id}/extend`, body);
export const swapVehicle = (id, body) => api.post(`/contracts/${id}/swap-vehicle`, body);
export const returnVehicle = (id, body) => api.post(`/contracts/${id}/return`, body);
export const activeRentals = () => api.get("/rentals/active");


export const listWorkOrders = (params) => api.get("/maintenance/work-orders", params);
export const createWorkOrder = (body) => api.post("/maintenance/work-orders", body);
export const updateWorkOrder = (id, body) => api.put(`/maintenance/work-orders/${id}`, body);
export const maintenanceSummary = (vehicleId) => api.get(`/maintenance/summary/${vehicleId}`);


export const listDrivers = (params) => api.get("/drivers", params);
export const createDriver = (body) => api.post("/drivers", body);
export const updateDriver = (id, body) => api.put(`/drivers/${id}`, body);


export const listTrips = (params) => api.get("/trips", params);
export const getTrip = (id) => api.get(`/trips/${id}`);
export const createTrip = (body) => api.post("/trips", body);
export const addTripCost = (id, body) => api.post(`/trips/${id}/costs`, body);
export const addProofOfDelivery = (id, body) => api.post(`/trips/${id}/pod`, body);
export const closeTrip = (id, body) => api.post(`/trips/${id}/close`, body);


export const listDamages = (params) => api.get("/damages", params);
export const createDamage = (body) => api.post("/damages", body);
export const updateDamage = (id, body) => api.patch(`/damages/${id}`, body);
export const listIncidents = (params) => api.get("/incidents", params);
export const createIncident = (body) => api.post("/incidents", body);
export const listInsurancePolicies = (params) => api.get("/insurance-policies", params);
export const createInsurancePolicy = (body) => api.post("/insurance-policies", body);
export const listInsuranceClaims = (params) => api.get("/insurance-claims", params);
export const createInsuranceClaim = (body) => api.post("/insurance-claims", body);
export const updateInsuranceClaim = (id, body) => api.patch(`/insurance-claims/${id}`, body);


export const pendingApprovals = () => api.get("/approvals/pending");
export const requestApproval = (body) => api.post("/approvals", body);
export const decideApproval = (id, body) => api.post(`/approvals/${id}/decide`, body);


export const keepBookingHold = (id) => api.post(`/bookings/${id}/keep-hold`);
export const releaseExpiredHolds = () => api.post("/bookings/release-expired-holds");


export const listCommunications = (params) => api.get("/communications", params);
export const logCommunication = (body) => api.post("/communications", body);


export const listServiceSchedules = (params) => api.get("/service-schedules", params);
export const createServiceSchedule = (body) => api.post("/service-schedules", body);
export const updateServiceSchedule = (id, body) => api.put(`/service-schedules/${id}`, body);
export const bookScheduledService = (id, body) => api.post(`/service-schedules/${id}/work-order`, body);


export const listTransfers = (params) => api.get("/vehicle-transfers", params);
export const requestTransfer = (body) => api.post("/vehicle-transfers", body);
export const dispatchTransfer = (id, body) => api.post(`/vehicle-transfers/${id}/dispatch`, body);
export const receiveTransfer = (id, body) => api.post(`/vehicle-transfers/${id}/receive`, body);
export const cancelTransfer = (id) => api.post(`/vehicle-transfers/${id}/cancel`);
