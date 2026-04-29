// config.js - CẤU HÌNH DUY NHẤT CHO TOÀN DỰ ÁN
export const CLOUDINARY_CONFIG = {
    cloudName: "dexdag9k7",  // ← CLOUD NAME ĐÃ XÁC NHẬN
    uploadPreset: "mixed_coffee_upload"  // ← UPLOAD PRESET ĐÃ TEST THÀNH CÔNG
};

export const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBEJuWbx6HeeUDQJe-g77WvYVUII_HPpSc",
    authDomain: "fir-nosql-student.firebasestorage.app",
    projectId: "fir-nosql-student",
    storageBucket: "fir-nosql-student.firebasestorage.app",
    messagingSenderId: "206354302704",
    appId: "1:206354302704:web:xxxxxxxxxxxxxxxxxxxxxx"
};

// Các collection names
export const COLLECTIONS = {
    USERS: "users",
    PRODUCTS: "thuc_don",
    ORDERS: "don_hang",
    CONTACTS: "lien_he",
    NEWS: "tin_tuc"
};

// Order status
export const ORDER_STATUS = {
    PENDING: "pending",
    CONFIRMED: "confirmed",
    COMPLETED: "completed",
    CANCELLED: "cancelled"
};

// User roles
export const USER_ROLES = {
    ADMIN: "admin",
    CUSTOMER: "customer",
    STAFF: "staff"
};

// Thêm vào config.js
export const NEWS_CONFIG = {
    collection: "tin_tuc",
    categories: {
        PROMOTION: "khuyen_mai",
        EVENT: "su_kien", 
        OPENING: "khai_truong",
        PRODUCT: "san_pham",
        WORKSHOP: "workshop",
        COMMUNITY: "cong_dong"
    },
    status: {
        DRAFT: "draft",
        PUBLISHED: "published",
        ARCHIVED: "archived"
    }
};