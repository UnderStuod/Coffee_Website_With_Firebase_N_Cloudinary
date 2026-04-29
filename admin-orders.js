import { checkAuth, logoutUser, getAllOrders, updateOrderStatus } from './app.js';
import { 
    db, 
    collection, 
    getDocs, 
    onSnapshot, 
    query, 
    orderBy 
} from './app.js';

// Khởi tạo
document.addEventListener('DOMContentLoaded', async () => {
    console.log("Admin Orders page loaded");
    
    // Kiểm tra quyền Admin
    checkAuth(true);
    
    // Xử lý đăng xuất
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.onclick = logoutUser;
    }
    
    // Load đơn hàng
    await loadOrders();
    
    // Setup filter
    const filterStatus = document.getElementById('filter-status');
    if (filterStatus) {
        filterStatus.addEventListener('change', loadOrders);
    }
    
    // Real-time updates
    setupRealTimeUpdates();
});

async function loadOrders() {
    const filter = document.getElementById('filter-status')?.value || 'all';
    const tbody = document.getElementById('orders-body');
    
    if (!tbody) return;
    
    tbody.innerHTML = `
        <tr>
            <td colspan="7" class="text-center py-4">
                <div class="spinner-border text-warning" role="status"></div>
                <p class="mt-2 text-muted">Đang tải đơn hàng...</p>
            </td>
        </tr>`;
    
    try {
        const orders = await getAllOrders();
        
        // Filter orders
        let filteredOrders = orders;
        if (filter !== 'all') {
            filteredOrders = orders.filter(order => order.status === filter);
        }
        
        if (filteredOrders.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center py-4">
                        <i class="fas fa-clipboard-list fa-3x text-muted mb-3"></i>
                        <h5 class="text-muted">Không có đơn hàng nào</h5>
                    </td>
                </tr>`;
            return;
        }
        
        // Render orders
        tbody.innerHTML = filteredOrders.map(order => `
            <tr id="order-${order.id}">
                <td>
                    <strong>#${order.id.substring(0, 8)}</strong>
                    <br>
                    <small class="text-muted">${new Date(order.createdAt).toLocaleDateString('vi-VN')}</small>
                </td>
                <td>
                    <div>${order.customerEmail || 'Chưa có email'}</div>
                    ${order.customerInfo?.ho_ten ? `<div><small><strong>Tên:</strong> ${order.customerInfo.ho_ten}</small></div>` : ''}
                    ${order.customerInfo?.sdt ? `<div><small><strong>ĐT:</strong> ${order.customerInfo.sdt}</small></div>` : ''}
                </td>
                <td>
                    <div class="small">
                        ${order.items ? order.items.map(item => 
                            `<div>${item.ten || item.name} x${item.so_luong || 1}</div>`
                        ).join('') : 'Không có sản phẩm'}
                    </div>
                </td>
                <td>
                    <strong class="text-warning">${parseInt(order.total || 0).toLocaleString('vi-VN')}đ</strong>
                </td>
                <td>
                    <span class="badge ${getStatusBadgeClass(order.status)}">
                        ${getStatusText(order.status)}
                    </span>
                </td>
                <td>
                    ${new Date(order.createdAt).toLocaleString('vi-VN')}
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary" onclick="viewOrderDetail('${order.id}')">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn btn-outline-success" onclick="updateOrder('${order.id}', 'confirmed')" ${order.status !== 'pending' ? 'disabled' : ''}>
                            <i class="fas fa-check"></i>
                        </button>
                        <button class="btn btn-outline-warning" onclick="updateOrder('${order.id}', 'completed')" ${order.status !== 'confirmed' ? 'disabled' : ''}>
                            <i class="fas fa-flag-checkered"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
        
    } catch (error) {
        console.error("Error loading orders:", error);
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4 text-danger">
                    <i class="fas fa-exclamation-triangle fa-2x mb-2"></i>
                    <div>Lỗi tải đơn hàng</div>
                    <small>${error.message}</small>
                </td>
            </tr>`;
    }
}

function getStatusBadgeClass(status) {
    switch(status) {
        case 'pending': return 'bg-warning';
        case 'confirmed': return 'bg-info';
        case 'completed': return 'bg-success';
        case 'cancelled': return 'bg-danger';
        default: return 'bg-secondary';
    }
}

function getStatusText(status) {
    switch(status) {
        case 'pending': return 'Chờ xác nhận';
        case 'confirmed': return 'Đã xác nhận';
        case 'completed': return 'Hoàn thành';
        case 'cancelled': return 'Đã hủy';
        default: return status;
    }
}

// Global functions for buttons
window.viewOrderDetail = async (orderId) => {
    alert(`Xem chi tiết đơn hàng ${orderId}\nTính năng đang phát triển...`);
};

window.updateOrder = async (orderId, newStatus) => {
    if (!confirm(`Xác nhận chuyển trạng thái đơn hàng sang "${getStatusText(newStatus)}"?`)) {
        return;
    }
    
    try {
        await updateOrderStatus(orderId, newStatus);
        alert(`✅ Đã cập nhật trạng thái đơn hàng!`);
        
        // Update UI
        const badge = document.querySelector(`#order-${orderId} .badge`);
        if (badge) {
            badge.className = `badge ${getStatusBadgeClass(newStatus)}`;
            badge.textContent = getStatusText(newStatus);
        }
        
        // Disable/enable buttons
        const row = document.getElementById(`order-${orderId}`);
        if (row) {
            const buttons = row.querySelectorAll('button');
            buttons.forEach(btn => {
                if (btn.onclick && btn.onclick.toString().includes('updateOrder')) {
                    btn.disabled = true;
                }
            });
        }
        
    } catch (error) {
        alert(`❌ Lỗi cập nhật: ${error.message}`);
    }
};

function setupRealTimeUpdates() {
    try {
        // Real-time listener for orders
        const ordersRef = collection(db, "don_hang");
        const q = query(ordersRef, orderBy("createdAt", "desc"));
        
        onSnapshot(q, (snapshot) => {
            console.log("Orders updated in real-time");
            loadOrders();
        });
    } catch (error) {
        console.error("Error setting up real-time updates:", error);
    }
}