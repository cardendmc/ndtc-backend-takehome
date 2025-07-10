import axios from 'axios';

const resetDB = async function () {
  await axios.post('http://localhost:3001/api/admin/clear');
  return axios.post('http://localhost:3001/api/admin/generate');
};

const clearDB = async function () {
  return axios.post('http://localhost:3001/api/admin/clear');
}

const getEndpoint = function (endpoint, params = {}) {
  return axios.get(`http://localhost:3001/api/${endpoint}`, params);
};

const getEndpointById = function (endpoint, id, params = {}) {
  return axios.get(`http://localhost:3001/api/${endpoint}/${id}`, params);
};

const postEndpoint = function (endpoint, params = {}) {
  return axios.post(`http://localhost:3001/api/${endpoint}`, params);
};

const updateEndpoint = function (endpoint, id, params = {}) {
  return axios.put(`http://localhost:3001/api/${endpoint}/${id}`, params);
};

const deleteEndpoint = function (endpoint, id, params = {}) {
  return axios.delete(`http://localhost:3001/api/${endpoint}/${id}`, params);
}

const postDeletionEndpoint = function (endpoint, id, params = {}) {
  return axios.post(`http://localhost:3001/api/${endpoint}/${id}/deletions`, params);
}

const deleteDeletionEndpoint = function (endpoint, id, params = {}) {
  return axios.delete(`http://localhost:3001/api/${endpoint}/${id}/deletions`, params);
}

const getDeletionsEndpoint = function (endpoint, params = {}) {
  return axios.get(`http://localhost:3001/api/${endpoint}/deletions`, params);
}

export {
  resetDB,
  clearDB,
  getEndpoint,
  postEndpoint,
  getEndpointById,
  updateEndpoint,
  deleteEndpoint,
  postDeletionEndpoint,
  deleteDeletionEndpoint,
  getDeletionsEndpoint,
}