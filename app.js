import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getAuth, 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
    getFirestore, 
    doc, 
    getDoc, 
    setDoc, 
    collection, 
    addDoc, 
    getDocs,
    query,
    where,
    orderBy
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

import { CLOUDINARY_CONFIG, FIREBASE_CONFIG } from './config.js';

// Khởi tạo Firebase
const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);

console.log("🔥 Firebase đã khởi động thành công!");

// =============== CLOUDINARY UPLOAD FUNCTION ===============
export const uploadToCloudinary = async (file) => {
    try {
        console.log("📤 Bắt đầu upload lên Cloudinary...");
        console.log("⚙️ Cấu hình:", CLOUDINARY_CONFIG);
        
        const formData = new FormData();
        formData.append("file", file);
        formData.append("upload_preset", CLOUDINARY_CONFIG.uploadPreset);
        formData.append("cloud_name", CLOUDINARY_CONFIG.cloudName);
        
        // CHỈ SỬ DỤNG CÁC PARAMETERS CHO PHÉP KHI UNSIGNED UPLOAD:
        // https://cloudinary.com/documentation/upload_images#unsigned_upload
        formData.append("folder", "mixed_coffee/products");
        formData.append("tags", "mixed_coffee,product");
        
        // KHÔNG ĐƯỢC DÙNG: transformation, width, height, crop, etc.
        // Chỉ được dùng: upload_preset, callback, public_id, folder, tags, context, metadata, etc.
        
        const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`;
        console.log("🌐 API URL:", url);
        console.log("📁 File info:", {
            name: file.name,
            size: (file.size / 1024).toFixed(2) + 'KB',
            type: file.type
        });

        const response = await fetch(url, {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error("❌ Cloudinary error:", errorData);
            throw new Error(errorData.error?.message || `Upload failed: ${response.status}`);
        }

        const data = await response.json();
        console.log("✅ Upload thành công!");
        console.log("📷 URL:", data.secure_url);
        console.log("📊 Full response:", data);
        
        return {
            url: data.secure_url,
            public_id: data.public_id,
            width: data.width,
            height: data.height,
            format: data.format
        };
        
    } catch (error) {
        console.error("❌ Cloudinary Upload Error:", error);
        throw error;
    }
};

// =============== AUTHENTICATION ===============
export async function handleAuth(isRegister, email, pass) {
    console.log(`handleAuth called: isRegister=${isRegister}, email=${email}`);
    
    if (!email || !pass) { 
        console.error("Validation failed: missing email or password");
        alert("Thiếu email hoặc mật khẩu!"); 
        return; 
    }

    try {
        if (isRegister) {
            console.log("Starting registration process...");
            const userCred = await createUserWithEmailAndPassword(auth, email, pass);
            console.log("Auth successful, user UID:", userCred.user.uid);
            
            // Tạo user document trong Firestore
            await setDoc(doc(db, "users", userCred.user.uid), {
                email: email,
                role: 'customer', 
                ngay_tao: new Date().toISOString(),
                ho_ten: "",
                sdt: "",
                dia_chi: ""
            });
            
            console.log("User document created in Firestore");
            alert("✅ Đăng ký thành công! Chuyển hướng về trang chủ...");
            
            // Chuyển hướng về trang chủ
            window.location.href = 'index.html'; 
            
        } else {
            // Đăng nhập
            await signInWithEmailAndPassword(auth, email, pass);
            
            // Lấy thông tin user
            const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
            
            if (userDoc.exists() && userDoc.data().role === 'admin') {
                window.location.href = 'admin.html'; 
            } else {
                window.location.href = 'index.html'; 
            }
        }
    } catch (error) {
        console.error("Auth Error Details:", {
            code: error.code,
            message: error.message,
            fullError: error
        });
        
        // Xử lý lỗi chi tiết
        switch(error.code) {
            case 'auth/email-already-in-use':
                alert("Email này đã được đăng ký! Vui lòng dùng email khác.");
                break;
            case 'auth/invalid-email':
                alert("Email không hợp lệ!");
                break;
            case 'auth/weak-password':
                alert("Mật khẩu quá yếu! Vui lòng đặt mật khẩu ít nhất 6 ký tự.");
                break;
            case 'auth/invalid-credential':
                alert("Sai email hoặc mật khẩu!");
                break;
            case 'auth/user-not-found':
                alert("Tài khoản không tồn tại!");
                break;
            case 'auth/too-many-requests':
                alert("Quá nhiều yêu cầu! Vui lòng thử lại sau.");
                break;
            default:
                alert("Lỗi: " + error.message);
        }
    }
}

export function checkAuth(requireAdmin = false) {
    onAuthStateChanged(auth, async (user) => {
        const userDisplay = document.getElementById('user-display');
        const loginBtn = document.getElementById('btn-login-nav');
        const logoutBtn = document.getElementById('btn-logout-nav');
        const adminLink = document.getElementById('nav-admin');

        if (user) {
            if(userDisplay) userDisplay.innerText = `Hi, ${user.email}`;
            if(loginBtn) loginBtn.style.display = 'none';
            if(logoutBtn) logoutBtn.style.display = 'inline-block';

            const userDoc = await getDoc(doc(db, "users", user.uid));
            const isAdmin = userDoc.exists() && userDoc.data().role === 'admin';

            if (isAdmin && adminLink) adminLink.style.display = 'inline-block';

            if (requireAdmin && !isAdmin) {
                alert("⛔ Bạn không có quyền Admin!");
                window.location.href = 'index.html';
            }
        } else {
            if(userDisplay) userDisplay.innerText = '';
            if(loginBtn) loginBtn.style.display = 'inline-block';
            if(logoutBtn) logoutBtn.style.display = 'none';
            if(adminLink) adminLink.style.display = 'none';
            
            if (requireAdmin) {
                window.location.href = 'login.html';
            }
        }
    });
}

export function logoutUser() {
    if(confirm("Bạn muốn đăng xuất?")) {
        signOut(auth).then(() => {
            window.location.href = 'index.html';
        });
    }
}

// =============== PRODUCT MANAGEMENT ===============
export async function handleAddProduct() {
    console.log("🛠️ Admin đang thêm món mới...");

    // 1. Kiểm tra đăng nhập
    const user = auth.currentUser;
    if (!user) { 
        alert("⚠️ Vui lòng đăng nhập!");
        window.location.href = 'login.html'; 
        return; 
    }
    
    // 2. Kiểm tra quyền Admin
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (!userDoc.exists() || userDoc.data().role !== 'admin') {
        alert("⛔ Bạn không có quyền Admin!");
        window.location.href = 'index.html';
        return;
    }

    // 3. Lấy dữ liệu từ form
    const name = document.getElementById('prod-name').value.trim();
    const price = document.getElementById('prod-price').value;
    const category = document.getElementById('prod-category')?.value || 'drink';
    const description = document.getElementById('prod-desc')?.value.trim() || '';
    const fileInput = document.getElementById('prod-img');
    const file = fileInput.files[0];

    // 4. Validate dữ liệu
    if (!name) { 
        alert("⚠️ Vui lòng nhập tên món!"); 
        document.getElementById('prod-name').focus();
        return; 
    }
    
    if (!price || price < 1000) { 
        alert("⚠️ Giá tiền không hợp lệ (tối thiểu 1,000đ)!"); 
        document.getElementById('prod-price').focus();
        return; 
    }
    
    if (!file) { 
        alert("⚠️ Vui lòng chọn ảnh sản phẩm!"); 
        return; 
    }

    // 5. Lấy nút submit
    const btn = document.getElementById('btn-submit');
    const originalText = btn.innerHTML;

    try {
        // ========== PHẦN UPLOAD LÊN CLOUDINARY ==========
        console.log("📤 Bắt đầu upload ảnh...");
        
        btn.innerHTML = '<i class="fas fa-cloud-upload-alt"></i> Đang upload ảnh...';
        btn.disabled = true;

        // Upload ảnh lên Cloudinary
        const cloudinaryResult = await uploadToCloudinary(file);
        
        // ========== PHẦN LƯU VÀO FIRESTORE ==========
        btn.innerHTML = '<i class="fas fa-database"></i> Đang lưu vào database...';
        
        // Tạo document trong Firestore
        const productData = {
            ten: name,
            gia: Number(price),
            danh_muc: category,
            mo_ta: description,
            anh: cloudinaryResult.url,  // ← URL từ Cloudinary
            public_id: cloudinaryResult.public_id,  // Lưu public_id để quản lý
            ngay_tao: new Date().toISOString(),
            trang_thai: "active",
            luot_xem: 0
        };

        await addDoc(collection(db, "thuc_don"), productData);
        
        // ========== THÔNG BÁO THÀNH CÔNG ==========
        console.log("💾 Đã lưu vào Firestore thành công!");
        
        // Hiển thị thông báo
        btn.innerHTML = '<i class="fas fa-check-circle"></i> Thành công!';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-success');
        
        // Thông báo chi tiết
        const successMessage = `
            ✅ Đã thêm món "<strong>${name}</strong>" thành công!
            
            📋 Thông tin sản phẩm:
            • Tên: ${name}
            • Giá: ${parseInt(price).toLocaleString('vi-VN')}đ
            • Danh mục: ${getCategoryName(category)}
            • Ảnh: Đã upload lên Cloudinary
        `;
        
        // Hiển thị thông báo
        showCustomAlert(successMessage, 'success');
        
        // Reset form sau 2 giây
        setTimeout(() => {
            document.getElementById('add-product-form').reset();
            if (typeof resetImagePreview === 'function') {
                resetImagePreview();
            }
            
            // Reset nút
            btn.innerHTML = originalText;
            btn.disabled = false;
            btn.classList.remove('btn-success');
            btn.classList.add('btn-primary');
        }, 2000);

    } catch (error) {
        console.error("❌ Lỗi trong quá trình thêm sản phẩm:", error);
        
        // Hiển thị lỗi
        btn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Lỗi!';
        btn.classList.remove('btn-primary');
        btn.classList.add('btn-danger');
        
        let errorMessage = "Lỗi khi thêm sản phẩm: ";
        
        if (error.message.includes("Transformation parameter")) {
            errorMessage = "❌ Lỗi Cloudinary: Không được dùng transformation khi upload unsigned!";
            errorMessage += "\n\nĐã sửa lỗi trong code. Vui lòng thử lại.";
        } else if (error.message.includes("Cloudinary")) {
            errorMessage = "❌ Lỗi upload ảnh lên Cloudinary!\n\n";
            errorMessage += "Nguyên nhân có thể:\n";
            errorMessage += "1. Upload preset chưa được kích hoạt\n";
            errorMessage += "2. File ảnh quá lớn (>10MB)\n";
            errorMessage += "3. Kết nối mạng không ổn định";
        } else if (error.message.includes("Firestore")) {
            errorMessage = "❌ Lỗi lưu vào database!\n";
            errorMessage += "Kiểm tra Firestore Rules hoặc kết nối mạng.";
        } else {
            errorMessage += error.message;
        }
        
        showCustomAlert(errorMessage, 'error');
        
        // Reset nút
        setTimeout(() => {
            btn.innerHTML = originalText;
            btn.disabled = false;
            btn.classList.remove('btn-danger');
            btn.classList.add('btn-primary');
        }, 3000);
    }
}

// Hàm helper
function getCategoryName(category) {
    const categories = {
        'coffee': 'Cà phê',
        'tea': 'Trà',
        'drink': 'Đồ uống khác',
        'food': 'Đồ ăn vặt',
        'dessert': 'Tráng miệng',
        'combo': 'Combo'
    };
    return categories[category] || category;
}

// Hàm hiển thị thông báo đẹp
function showCustomAlert(message, type = 'info') {
    // Tạo alert div nếu chưa có style
    if (!document.getElementById('custom-alert-styles')) {
        const style = document.createElement('style');
        style.id = 'custom-alert-styles';
        style.textContent = `
            .custom-alert {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 9999;
                min-width: 300px;
                max-width: 500px;
                animation: slideIn 0.3s ease;
                border-radius: 10px;
                box-shadow: 0 5px 15px rgba(0,0,0,0.2);
                overflow: hidden;
            }
            .alert-success {
                background: linear-gradient(135deg, #4CAF50, #45a049);
                color: white;
            }
            .alert-error {
                background: linear-gradient(135deg, #f44336, #d32f2f);
                color: white;
            }
            .alert-content {
                padding: 15px 20px;
                display: flex;
                align-items: flex-start;
            }
            .alert-icon {
                font-size: 24px;
                margin-right: 15px;
                margin-top: 2px;
            }
            .alert-message {
                flex: 1;
                line-height: 1.5;
                font-size: 14px;
            }
            .alert-close {
                background: none;
                border: none;
                color: white;
                font-size: 24px;
                cursor: pointer;
                padding: 0;
                margin-left: 10px;
                line-height: 1;
            }
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `custom-alert alert-${type}`;
    alertDiv.innerHTML = `
        <div class="alert-content">
            <div class="alert-icon">
                ${type === 'success' ? '✅' : '❌'}
            </div>
            <div class="alert-message">${message}</div>
            <button class="alert-close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
    `;
    
    document.body.appendChild(alertDiv);
    
    // Tự động xóa sau 5 giây
    setTimeout(() => {
        if (alertDiv.parentElement) {
            alertDiv.remove();
        }
    }, 5000);
}

// =============== MENU LOADING ===============
export function loadMenu() {
    const list = document.getElementById('menu-grid');
    if (!list) return;

    list.innerHTML = '<div class="col-12 text-center py-5"><div class="spinner-border text-warning" role="status"></div><p class="mt-2 text-muted">Đang tải menu...</p></div>';

    getDocs(collection(db, "thuc_don")).then((snapshot) => {
        list.innerHTML = "";

        if(snapshot.empty) {
            list.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-coffee fa-3x text-muted mb-3"></i>
                    <h4 class="text-muted">Menu đang được cập nhật</h4>
                    <p class="text-muted">Vui lòng quay lại sau!</p>
                </div>`;
            return;
        }

        snapshot.forEach(doc => {
            const data = doc.data();
            const productId = doc.id;
            
            let imageSrc = data.anh;
            if (!imageSrc || !imageSrc.startsWith('http')) {
                imageSrc = "https://placehold.co/400x300?text=No+Image";
            }

            list.innerHTML += `
                <div class="col-md-3 mb-4 fade-in-up">
                    <div class="menu-card h-100 shadow-sm" style="background: white; border-radius: 10px; overflow: hidden;">
                        <div style="height: 250px; overflow: hidden; background: #eee; position: relative;">
                            <img src="${imageSrc}" class="card-img-top" alt="${data.ten}" 
                                 style="width: 100%; height: 100%; object-fit: cover;"
                                 onerror="this.src='https://placehold.co/400x300?text=Error'">
                            ${data.danh_muc ? `<span class="badge bg-warning position-absolute" style="top: 10px; left: 10px;">${getCategoryName(data.danh_muc)}</span>` : ''}
                        </div>
                        <div class="card-body text-center p-3">
                            <h5 class="card-title fw-bold" style="color: #00334e">${data.ten}</h5>
                            ${data.mo_ta ? `<p class="card-text small text-muted mb-2">${data.mo_ta}</p>` : ''}
                            <h4 class="card-price fw-bold" style="color: #d4af37">${parseInt(data.gia).toLocaleString('vi-VN')}đ</h4>
                            
                            <button class="btn btn-warning w-100 fw-bold mt-2" 
                                    onclick="window.datMon('${data.ten.replace(/'/g, "\\'")}', '${data.gia}')">
                                <i class="fas fa-shopping-cart me-2"></i>Đặt Ngay
                            </button>
                        </div>
                    </div>
                </div>`;
        });
    }).catch(error => {
        console.error("Error loading menu:", error);
        list.innerHTML = `
            <div class="col-12 text-center py-5">
                <i class="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                <h4 class="text-danger">Lỗi tải menu</h4>
                <p class="text-muted">Vui lòng thử lại sau!</p>
            </div>`;
    });
}

// =============== CONTACT FORM ===============
export async function handleContactSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const msg = document.getElementById('contact-message').value.trim();
    const phone = document.getElementById('contact-phone')?.value.trim() || '';

    if (!name || !email || !msg) { 
        alert("Vui lòng điền đủ thông tin bắt buộc!"); 
        return; 
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert("Email không hợp lệ!");
        return;
    }

    const btn = document.getElementById('btn-send');
    const originalText = btn.innerText;
    
    btn.innerText = "Đang gửi...";
    btn.disabled = true;

    try {
        await addDoc(collection(db, "lien_he"), {
            ten: name, 
            email: email, 
            sdt: phone,
            noi_dung: msg, 
            ngay_gui: new Date().toISOString(),
            trang_thai: "chua_xu_ly"
        });
        
        alert("✅ Đã gửi liên hệ thành công! Chúng tôi sẽ phản hồi sớm nhất.");
        document.getElementById('contact-form').reset();
        
    } catch (error) {
        console.error("Error submitting contact:", error);
        alert("Lỗi gửi liên hệ: " + error.message);
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
}

// =============== ORDER MANAGEMENT ===============
export async function createOrder(items, total, customerInfo = {}) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error("Chưa đăng nhập");

        const orderRef = await addDoc(collection(db, "don_hang"), {
            items: items,
            total: total,
            customerEmail: user.email,
            customerInfo: {
                ...customerInfo,
                userId: user.uid
            },
            status: "pending",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        return orderRef.id;
    } catch (error) {
        console.error("Lỗi tạo đơn hàng:", error);
        throw error;
    }
}

export async function getUserOrders() {
    try {
        const user = auth.currentUser;
        if (!user) return [];

        const ordersRef = collection(db, "don_hang");
        const q = query(
            ordersRef, 
            where("customerInfo.userId", "==", user.uid),
            orderBy("createdAt", "desc")
        );
        
        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error("Lỗi lấy đơn hàng:", error);
        return [];
    }
}

export async function getAllOrders() {
    try {
        const user = auth.currentUser;
        if (!user) return [];

        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (!userDoc.exists() || userDoc.data().role !== 'admin') {
            throw new Error("Không có quyền admin");
        }

        const ordersRef = collection(db, "don_hang");
        const q = query(ordersRef, orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);

        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error("Lỗi lấy tất cả đơn hàng:", error);
        return [];
    }
}

export async function updateOrderStatus(orderId, newStatus) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error("Chưa đăng nhập");

        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (!userDoc.exists() || userDoc.data().role !== 'admin') {
            throw new Error("Không có quyền admin");
        }

        await setDoc(doc(db, "don_hang", orderId), {
            status: newStatus,
            updatedAt: new Date().toISOString()
        }, { merge: true });

        return true;
    } catch (error) {
        console.error("Lỗi cập nhật đơn hàng:", error);
        throw error;
    }
}

// =============== GLOBAL FUNCTIONS ===============
window.datMon = (ten, gia) => {
    const user = auth.currentUser;
    if (!user) {
        if (confirm("Bạn cần đăng nhập để đặt hàng! Đến trang đăng nhập?")) {
            window.location.href = 'login.html';
        }
        return;
    }
    
    alert(`🎉 Đã thêm vào giỏ hàng:\n\n☕ ${ten}\n💰 Giá: ${parseInt(gia).toLocaleString('vi-VN')}đ`);
    
    // Có thể thêm vào localStorage hoặc Firestore giỏ hàng ở đây
    const cart = JSON.parse(localStorage.getItem('mixed_coffee_cart') || '[]');
    cart.push({
        ten: ten,
        gia: gia,
        so_luong: 1,
        thoi_gian: new Date().toISOString()
    });
    localStorage.setItem('mixed_coffee_cart', JSON.stringify(cart));
};

// =============== NEWS MANAGEMENT ===============

// Hàm lấy danh sách tin tức
export async function getNewsList(category = 'all', limit = 10) {
    try {
        const newsRef = collection(db, "tin_tuc");
        let q;
        
        if (category === 'all') {
            q = query(
                newsRef,
                where("status", "==", "published"),
                orderBy("created_at", "desc")
            );
        } else {
            q = query(
                newsRef,
                where("category", "==", category),
                where("status", "==", "published"),
                orderBy("created_at", "desc")
            );
        }
        
        const snapshot = await getDocs(q);
        const newsList = [];
        
        snapshot.forEach(doc => {
            const data = doc.data();
            newsList.push({
                id: doc.id,
                ...data,
                readTime: calculateReadTime(data.content || "")
            });
        });
        
        // Giới hạn số lượng nếu cần
        return limit ? newsList.slice(0, limit) : newsList;
        
    } catch (error) {
        console.error("Error getting news:", error);
        return [];
    }
}

// Hàm tính thời gian đọc
function calculateReadTime(content) {
    if (!content) return 3;
    const text = content.replace(/<[^>]*>/g, '');
    const wordCount = text.split(/\s+/).length;
    return Math.max(1, Math.ceil(wordCount / 200));
}

// Hàm lấy tin tức chi tiết
export async function getNewsDetail(newsId) {
    try {
        const newsDoc = await getDoc(doc(db, "tin_tuc", newsId));
        
        if (newsDoc.exists()) {
            const data = newsDoc.data();
            // Tăng lượt xem
            await updateDoc(doc(db, "tin_tuc", newsId), {
                views: (data.views || 0) + 1
            });
            
            return {
                id: newsId,
                ...data,
                readTime: calculateReadTime(data.content || "")
            };
        }
        return null;
    } catch (error) {
        console.error("Error getting news detail:", error);
        return null;
    }
}

// Hàm lưu tin tức (cho admin) - ĐÃ SỬA
export async function saveNewsToFirestore(newsData, isUpdate = false, newsId = null) {
    try {
        // Kiểm tra quyền admin
        const user = auth.currentUser;
        if (!user) throw new Error("Chưa đăng nhập");
        
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (!userDoc.exists() || userDoc.data().role !== 'admin') {
            throw new Error("Không có quyền admin");
        }
        
        const newsWithTimestamp = {
            ...newsData,
            updated_at: new Date().toISOString(),
            author_id: user.uid
        };
        
        if (isUpdate && newsId) {
            // Update existing news
            await updateDoc(doc(db, "tin_tuc", newsId), newsWithTimestamp);
            return { success: true, id: newsId, message: "Cập nhật tin tức thành công!" };
        } else {
            // Create new news
            newsWithTimestamp.created_at = new Date().toISOString();
            newsWithTimestamp.views = 0;
            
            const docRef = await addDoc(collection(db, "tin_tuc"), newsWithTimestamp);
            return { success: true, id: docRef.id, message: "Đăng tin tức thành công!" };
        }
    } catch (error) {
        console.error("Error saving news:", error);
        return { success: false, message: "Lỗi: " + error.message };
    }
}

// Hàm xóa tin tức
export async function deleteNewsFromFirestore(newsId) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error("Chưa đăng nhập");
        
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (!userDoc.exists() || userDoc.data().role !== 'admin') {
            throw new Error("Không có quyền admin");
        }
        
        await deleteDoc(doc(db, "tin_tuc", newsId));
        return { success: true, message: "Đã xóa tin tức!" };
    } catch (error) {
        console.error("Error deleting news:", error);
        return { success: false, message: "Lỗi xóa tin tức: " + error.message };
    }
}