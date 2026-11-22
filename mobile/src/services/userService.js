import api from './api';

/**
 * Serviço de Usuários / Funcionários - CaseTrack
 * Encapsula chamadas para /api/v1/users para listagem e seleção de responsáveis.
 */
export const userService = {
  /**
   * Lista todos os funcionários / usuários cadastrados
   * @param {{ skip?: number, take?: number }} [params]
   */
  async list(params = {}) {
    const response = await api.get('/users', { params });
    return response.data;
  },

  /**
   * Obtém dados de um usuário específico pelo ID
   * @param {string} id
   */
  async getById(id) {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },
};

export default userService;
