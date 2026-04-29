// firebase-config.js
// Firebase Configuration
export const FIREBASE_CONFIG = {
    apiKey: "AIzaSyBEJuWbx6HeeUDQJe-g77WvYVUII_HPpSc",
    authDomain: "fir-nosql-student.firebasestorage.app",
    projectId: "fir-nosql-student",
    storageBucket: "fir-nosql-student.firebasestorage.app",
    messagingSenderId: "206354302704",
    appId: "1:206354302704:web:xxxxxxxxxxxxxxxxxxxxxx"
};

// Cloudinary Configuration
// LƯU Ý: Bạn cần thay đổi các giá trị này bằng tài khoản Cloudinary của bạn
export const cloudinaryConfig = {
    cloudName: "dexdag9k7", // Thay bằng cloud name của bạn
    uploadPreset: "mixed_coffee_upload" // Thay bằng upload preset của bạn
};

export const CLOUDINARY_UPLOAD_URL = `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`;

// Các collection names
export const COLLECTIONS = {
    USERS: "users",
    PRODUCTS: "thuc_don",
    ORDERS: "don_hang",
    CONTACTS: "lien_he"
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