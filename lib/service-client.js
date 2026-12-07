async function request(path, { method = 'GET', params = {}, body } = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) query.set(key, String(value));
  }
  const suffix = query.toString();
  const response = await fetch(suffix ? `${path}?${suffix}` : path, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error?.message || result.message || `Request failed (${response.status})`);
  }
  return result.data?.data ?? result.data;
}

export const listBusinesses = () => request('/api/services/business');
export const getBusiness = (id) => request('/api/services/business', { params: { id } });
export const listReviews = (id) => request('/api/services/business', { params: { id, type: 'reviews' } });
export const getBusinessSummary = () => request('/api/services/business', { params: { summary: true } });
export const submitReview = (...args) => request('/api/services/business', {
  method: 'POST',
  params: { type: 'review' },
  body: args[1],
});
export const reportSuspiciousBusiness = (...args) => request('/api/services/business', {
  method: 'POST',
  params: { type: 'report' },
  body: { businessId: args[1], comment: args[2] },
});

export const listBills = () => request('/api/services/bills');
export const createBill = (...args) => request('/api/services/bills', { method: 'POST', body: args[1] });
export const updateBill = (...args) => request('/api/services/bills', {
  method: 'PUT',
  params: { id: args[1] },
  body: args[2],
});
export const deleteBill = (...args) => request('/api/services/bills', { method: 'DELETE', params: { id: args[1] } });
export const markBillPaid = (...args) => request('/api/services/bills', {
  method: 'PUT',
  params: { id: args[1], action: 'pay' },
});
export const getBillsSummary = () => request('/api/services/bills', { params: { summary: true } });

export const listDocuments = () => request('/api/services/vault');
export const createDocument = (...args) => request('/api/services/vault', { method: 'POST', body: args[1] });
export const deleteDocument = (...args) => request('/api/services/vault', { method: 'DELETE', params: { id: args[1] } });
export const getVaultSummary = () => request('/api/services/vault', { params: { summary: true } });

export const listGovApps = () => request('/api/services/gov');
export const createGovApp = (...args) => request('/api/services/gov', { method: 'POST', body: args[1] });
export const updateGovApp = (...args) => request('/api/services/gov', {
  method: 'PUT',
  params: { id: args[1] },
  body: args[2],
});
export const deleteGovApp = (...args) => request('/api/services/gov', { method: 'DELETE', params: { id: args[1] } });
export const getGovSummary = () => request('/api/services/gov', { params: { summary: true } });
export const GOV_PORTALS = {
  nid: 'https://ecs.nidwings.gov.bd/',
  passport: 'https://www.dipp.gov.bd/',
  birth_certificate: 'https://brs.gov.bd/',
  land_mutation: 'https://ebhumi.gov.bd/',
  e_tin: 'https://enreg.tax.gov.bd/',
  driving_license: 'https://brta.gov.bd/',
  trade_license: 'https://citycorporation.gov.bd/',
  e_passport: 'https://www.dipp.gov.bd/',
  other: '#',
};

export const listJobs = () => request('/api/services/jobs');
export const createJob = (...args) => request('/api/services/jobs', { method: 'POST', body: args[1] });
export const updateJob = (...args) => request('/api/services/jobs', {
  method: 'PUT',
  params: { id: args[1] },
  body: args[2],
});
export const deleteJob = (...args) => request('/api/services/jobs', { method: 'DELETE', params: { id: args[1] } });
export const getJobsSummary = () => request('/api/services/jobs', { params: { summary: true } });

export const listItems = () => request('/api/services/lostfound');
export const listAllItems = () => request('/api/services/lostfound', { params: { type: 'all' } });
export const createItem = (...args) => request('/api/services/lostfound', { method: 'POST', body: args[1] });
export const updateItem = (...args) => request('/api/services/lostfound', {
  method: 'PUT',
  params: { id: args[1] },
  body: args[2],
});
export const deleteItem = (...args) => request('/api/services/lostfound', { method: 'DELETE', params: { id: args[1] } });
export const markResolved = (...args) => request('/api/services/lostfound', {
  method: 'PUT',
  params: { id: args[1], action: 'resolve' },
});
export const getLostFoundSummary = () => request('/api/services/lostfound', { params: { summary: true } });

export const listSubjects = () => request('/api/services/study');
export const createSubject = (...args) => request('/api/services/study', {
  method: 'POST',
  params: { type: 'subject' },
  body: args[1],
});
export const deleteSubject = (...args) => request('/api/services/study', {
  method: 'DELETE',
  params: { type: 'subject', id: args[1] },
});
export const listTopics = (id) => request('/api/services/study', { params: { type: 'topics', id } });
export const createTopic = (subjectId, data) => request('/api/services/study', {
  method: 'POST',
  params: { type: 'topic' },
  body: { ...data, subjectId },
});
export const toggleTopic = (id, isComplete) => request('/api/services/study', {
  method: 'PUT',
  params: { type: 'topic', id },
  body: { isComplete },
});
export const deleteTopic = (id) => request('/api/services/study', {
  method: 'DELETE',
  params: { type: 'topic', id },
});
export const getStudySummary = () => request('/api/services/study', { params: { summary: true } });

export const listContacts = () => request('/api/services/sos');
export const createContact = (...args) => request('/api/services/sos', { method: 'POST', body: args[1] });
export const deleteContact = (...args) => request('/api/services/sos', { method: 'DELETE', params: { id: args[1] } });
export const logSOS = (...args) => request('/api/services/sos', {
  method: 'POST',
  params: { type: 'sos' },
  body: args[1],
});
export const getSOSLogs = () => request('/api/services/sos', { params: { type: 'logs' } });
export const EMERGENCY_SERVICES = [
  { name: 'Police', phone: '999', type: 'police', description: 'Bangladesh Police Emergency' },
  { name: 'Fire Service', phone: '999', type: 'fire', description: 'Fire Service & Civil Defence' },
  { name: 'Ambulance', phone: '999', type: 'medical', description: 'National Ambulance Service' },
  { name: 'Cyber Crime Unit', phone: '+880-2-22338701', type: 'cyber', description: 'Bangladesh Cyber Crime Unit' },
  { name: 'CIRT', phone: '+880-2-9558982', type: 'cyber', description: 'Bangladesh Computer Incident Response Team' },
];

export const listSignatures = () => request('/api/services/signature');
export const createSignature = (...args) => request('/api/services/signature', { method: 'POST', body: args[1] });
export const deleteSignature = (...args) => request('/api/services/signature', { method: 'DELETE', params: { id: args[1] } });
export const verifySignature = (id) => request('/api/services/signature', { params: { id, verify: true } });
export const getSignatureSummary = () => request('/api/services/signature', { params: { summary: true } });
