// firebase-config.js
// Firebase Configuration


// Cloudinary Configuration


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
