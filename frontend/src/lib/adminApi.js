import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const makeAdminApi = (passcode) => {
  const headers = { "X-Admin-Passcode": passcode };
  return {
    auth: (code) => axios.post(`${API}/admin/auth`, { passcode: code }),
    listBookings: () => axios.get(`${API}/admin/bookings`, { headers }),
    updateBooking: (id, body) => axios.patch(`${API}/admin/bookings/${id}`, body, { headers }),
    deleteBooking: (id) => axios.delete(`${API}/admin/bookings/${id}`, { headers }),
    requestReview: (id) => axios.post(`${API}/admin/bookings/${id}/request_review`, {}, { headers }),
    listQuotes: () => axios.get(`${API}/admin/quotes`, { headers }),
    updateQuote: (id, body) => axios.patch(`${API}/admin/quotes/${id}`, body, { headers }),
    deleteQuote: (id) => axios.delete(`${API}/admin/quotes/${id}`, { headers }),
    stats: () => axios.get(`${API}/admin/stats`, { headers }),
    getSettings: () => axios.get(`${API}/admin/settings`, { headers }),
    updateSettings: (body) => axios.patch(`${API}/admin/settings`, body, { headers }),
    // Gallery
    listGallery: () => axios.get(`${API}/admin/gallery`, { headers }),
    createGalleryImage: (body) => axios.post(`${API}/admin/gallery`, body, { headers }),
    updateGalleryImage: (id, body) => axios.patch(`${API}/admin/gallery/${id}`, body, { headers }),
    deleteGalleryImage: (id) => axios.delete(`${API}/admin/gallery/${id}`, { headers }),
    // Reviews
    listReviews: () => axios.get(`${API}/admin/reviews`, { headers }),
    createReview: (body) => axios.post(`${API}/admin/reviews`, body, { headers }),
    updateReview: (id, body) => axios.patch(`${API}/admin/reviews/${id}`, body, { headers }),
    deleteReview: (id) => axios.delete(`${API}/admin/reviews/${id}`, { headers }),
  };
};

export const BOOKING_STATUS_META = {
  pending:   { label: "Pending",   cls: "border-amber-200 bg-amber-50 text-amber-700" },
  confirmed: { label: "Confirmed", cls: "border-brand-200 bg-brand-50 text-brand-700" },
  completed: { label: "Completed", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  cancelled: { label: "Cancelled", cls: "border-slate-200 bg-slate-100 text-slate-600" },
  no_show:   { label: "No-show",   cls: "border-rose-200 bg-rose-50 text-rose-700" },
};

export const QUOTE_STATUS_META = {
  new:       { label: "New",       cls: "border-brand-200 bg-brand-50 text-brand-700" },
  contacted: { label: "Contacted", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  converted: { label: "Converted", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  declined:  { label: "Declined",  cls: "border-slate-200 bg-slate-100 text-slate-600" },
};
