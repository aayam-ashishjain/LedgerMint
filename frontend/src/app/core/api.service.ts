import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  // Auth
  login(body: any) { return this.http.post<any>(`${this.base}/auth/login`, body); }
  register(body: any) { return this.http.post<any>(`${this.base}/auth/register`, body); }
  googleLogin(credential: string) { return this.http.post<any>(`${this.base}/auth/google`, { credential }); }

  // Dashboard
  getKpis() { return this.http.get<any>(`${this.base}/dashboard/kpis`); }

  // Profile & Banks
  getProfile() { return this.http.get<any>(`${this.base}/profile`); }
  saveProfile(body: any) { return this.http.put<any>(`${this.base}/profile`, body); }
  addBank(body: any) { return this.http.post<any>(`${this.base}/profile/banks`, body); }
  deleteBank(id: string) { return this.http.delete<any>(`${this.base}/profile/banks/${id}`); }

  // GST State Codes Master
  getGstStates() { return this.http.get<any[]>(`${this.base}/masters/states`); }

  // Clients
  getClients() { return this.http.get<any[]>(`${this.base}/masters/clients`); }
  addClient(body: any) { return this.http.post<any>(`${this.base}/masters/clients`, body); }
  importClients(clients: any[]) { return this.http.post<any>(`${this.base}/masters/clients/import`, { clients }); }
  deleteClient(id: string) { return this.http.delete<any>(`${this.base}/masters/clients/${id}`); }

  // Challan & Service Masters
  getItems(type?: string) {
    const q = type ? `?type=${type}` : '';
    return this.http.get<any[]>(`${this.base}/masters/items${q}`);
  }
  addItem(body: any) { return this.http.post<any>(`${this.base}/masters/items`, body); }
  importItems(items: any[]) { return this.http.post<any>(`${this.base}/masters/items/import`, { items }); }
  deleteItem(id: string) { return this.http.delete<any>(`${this.base}/masters/items/${id}`); }

  // Bills
  getBills() { return this.http.get<any[]>(`${this.base}/bills`); }
  getBill(id: string) { return this.http.get<any>(`${this.base}/bills/${id}`); }
  createBill(body: any) { return this.http.post<any>(`${this.base}/bills`, body); }
  createBatchChallan(body: any) { return this.http.post<any>(`${this.base}/bills/batch-challan`, body); }
  deleteBill(id: string) { return this.http.delete<any>(`${this.base}/bills/${id}`); }

  // Reconciliation
  getBankTxns() { return this.http.get<any[]>(`${this.base}/reconciliation/transactions`); }
  importBankTxns(transactions: any[]) { return this.http.post<any>(`${this.base}/reconciliation/import`, { transactions }); }
  mapPayment(body: any) { return this.http.post<any>(`${this.base}/reconciliation/map`, body); }

  // Admin
  getAdminStats() { return this.http.get<any>(`${this.base}/admin/stats`); }
  getAdminUsers() { return this.http.get<any[]>(`${this.base}/admin/users`); }
  updateUserStatus(id: string, status: 'PENDING' | 'APPROVED' | 'SUSPENDED') {
    return this.http.patch<any>(`${this.base}/admin/users/${id}/status`, { status });
  }
  updateUserPlan(id: string, plan: 'FREE' | 'PAID') {
    return this.http.patch<any>(`${this.base}/admin/users/${id}/plan`, { plan });
  }
  resetUserPassword(id: string, new_password: string) {
    return this.http.post<any>(`${this.base}/admin/users/${id}/reset-password`, { new_password });
  }
  deleteUserWithContent(id: string) {
    return this.http.delete<any>(`${this.base}/admin/users/${id}`);
  }
  getAdminUserClients(userId: string) {
    return this.http.get<any[]>(`${this.base}/admin/users/${userId}/clients`);
  }
  deleteAdminClient(clientId: string) {
    return this.http.delete<any>(`${this.base}/admin/clients/${clientId}`);
  }
}
