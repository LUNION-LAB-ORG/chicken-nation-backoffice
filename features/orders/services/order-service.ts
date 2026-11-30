import { getAuthToken } from "@/utils/authUtils";
import { OrderFormData } from '../types/order-form.types';
import { DeliveryFee, Order, OrderQuery, OrderStatus } from "../types/order.types";
import { PaginatedResponse, SortOrder } from "../../../types";
import { getHumanReadableError } from "@/utils/errorMessages";

const API_URL = process.env.NEXT_PUBLIC_API_PREFIX;
const BASE_URL = API_URL + '/orders';

// Fonction utilitaire pour construire et exécuter les requêtes
const prepareRequest = async <T>(baseUrl: string, endpoint: string, query?: T) => {
    const token = getAuthToken();

    if (!token) {
        throw new Error('Authentication required');
    }

    const params = new URLSearchParams();
    if (query) {
        Object.entries(query).forEach(([key, value]) => {
            if (value === undefined || value === null) return;
            if (Array.isArray(value)) {
                value.forEach(v => params.append(key, String(v)));
            } else {
                params.append(key, String(value));
            }
        });
    }

    const url = `${baseUrl}${endpoint}${params.toString() ? `?${params.toString()}` : ''}`;
    const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    return {
        url,
        headers
    }

};

export async function getAllOrders(params: OrderQuery = {
    page: 1,
    limit: 10,
    sortBy: 'created_at',
    sortOrder: SortOrder.DESC
}): Promise<PaginatedResponse<Order>> {

    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/', params);

        const response = await fetch(url, {
            method: 'GET',
            headers,
        });
        if (!response.ok) {
            if (response.status === 404) {
                return {
                    data: [], meta: {
                        total: 0,
                        page: 0,
                        limit: 0,
                        totalPages: 0
                    }
                };
            }
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as PaginatedResponse<Order>;
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function getOrderById(id: string): Promise<Order> {

    try {
        const { url, headers } = await prepareRequest(BASE_URL, `/${id}`);

        const response = await fetch(url, {
            method: 'GET',
            headers,
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as Order;
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {

    try {
        const { url, headers } = await prepareRequest(BASE_URL, `/${id}/status`);

        const response = await fetch(url, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({ status }),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as Order;
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function confirmKkiapayPayment(id: string, transactionId: string): Promise<Order> {

    try {
        const { url, headers } = await prepareRequest(BASE_URL, `/${id}/confirm-payment`);

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify({ transactionId }),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as Order;
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function deleteOrder(id: string): Promise<void> {

    try {
        const { url, headers } = await prepareRequest(BASE_URL, `/${id}`);

        const response = await fetch(url, {
            method: 'DELETE',
            headers,
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
    } catch (error) {
        throw new Error(error.message);
    }
}

export async function updateOrder(id: string, data: Partial<OrderFormData>): Promise<Order> {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, `/${id}`);

        const response = await fetch(url, {
            method: 'PATCH',
            headers,
            body: JSON.stringify(data)
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as Order;
    } catch (error) {
        throw new Error(error.message);
    }
}

export const addOrder = async (formData: OrderFormData) => {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/create');

        const response = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify(formData)
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as Order;
    } catch (error) {
        throw new Error(error.message);
    }
};

export interface DeliveryFeeQuery {
    lat: number;
    long: number;
    restaurant_id?: string;
    order_amount?: number;
    /** Client de la commande : pour les offres réservées aux étudiants ou à un niveau. */
    customer_id?: string;
    /** Plats du panier, séparés par des virgules : pour les offres limitées à des menus. */
    dish_ids?: string;
    /**
     * Commande en cours de modification. Sans elle, le serveur cherche les
     * offres du centre d'appels (saisie du personnel) ; avec elle, celles du
     * canal où la commande est née : corriger l'adresse d'une commande de
     * l'application ne lui retire pas l'offre de l'application.
     */
    order_id?: string;
}

export const getDeliveryFee = async (query?: DeliveryFeeQuery) => {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/frais-livraison', query);

        const response = await fetch(url, {
            method: 'GET',
            headers,
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
        return await response.json() as DeliveryFee;
    } catch (error) {
        throw new Error(error.message);
    }
};


export async function refreshOrders(): Promise<void> {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/refresh');
        const response = await fetch(url, {
            method: 'POST',
            headers,
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `HTTP error! status: ${response.status}`);
        }
    } catch (error) {
        throw new Error(error.message);
    }
}

// --- Export et Statistiques ---

export const exportReportOrdersToExcel = async (query: OrderQuery = {
    page: 1,
    limit: 10,
    sortBy: 'created_at',
    sortOrder: SortOrder.DESC
}) => {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/export-report-to-excel', query);
        const response = await fetch(url, { method: 'GET', headers });

        if (!response.ok) throw new Error('Download failed');

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;

        // Extraction du nom de fichier depuis les headers si possible
        link.setAttribute('download', `export-orders-${new Date().getTime()}.xlsx`);
        document.body.appendChild(link);
        link.click();
        link.remove();
    } catch (error) {
        throw new Error(getHumanReadableError(error));
    }
};

export const exportDeliveryPivotExcel = async (query: OrderQuery) => {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/export-delivery-pivot', query);
        const response = await fetch(url, { method: 'GET', headers });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Échec du téléchargement du rapport livraisons');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;

        const contentDisposition = response.headers.get('Content-Disposition');
        const filenameMatch = contentDisposition?.match(/filename="?([^"]+)"?/);
        const filename = filenameMatch?.[1] || `livraisons-par-restaurant-${new Date().getTime()}.xlsx`;

        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
        throw new Error(getHumanReadableError(error));
    }
};

// Export des livraisons (frais base/remise/facturé + infos pour rapprochement Turbo).
export const exportDeliveriesExcel = async (query: OrderQuery) => {
    try {
        const { url, headers } = await prepareRequest(BASE_URL, '/export-deliveries', query);
        const response = await fetch(url, { method: 'GET', headers });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Échec du téléchargement de l\'export livraisons');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;

        const contentDisposition = response.headers.get('Content-Disposition');
        const filenameMatch = contentDisposition?.match(/filename="?([^"]+)"?/);
        const filename = filenameMatch?.[1] || `livraisons-turbo-${new Date().getTime()}.xlsx`;

        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
        throw new Error(getHumanReadableError(error));
    }
};

export const exportMarketingReportPdf = async (query: OrderQuery) => {
    try {
        const STATS_URL = API_URL + '/statistics/marketing';
        const { url, headers } = await prepareRequest(STATS_URL, '/export-report-pdf', query);
        const response = await fetch(url, { method: 'GET', headers });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.message || 'Échec du téléchargement du rapport marketing');
        }

        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = downloadUrl;

        const contentDisposition = response.headers.get('Content-Disposition');
        const filenameMatch = contentDisposition?.match(/filename="?([^"]+)"?/);
        const filename = filenameMatch?.[1] || `rapport-marketing-${new Date().getTime()}.pdf`;

        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
        throw new Error(getHumanReadableError(error));
    }
};
