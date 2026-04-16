import { initializeApp } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-auth.js";
import { getFirestore, doc, setDoc, addDoc, collection, onSnapshot, query, orderBy, where, updateDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.4.0/firebase-firestore.js";

// === DÁN FIREBASE CONFIG CỦA DUY VÀO ĐÂY ===
const firebaseConfig = {

  apiKey: "AIzaSyDuBaS60xPppTr9Lwzr7XxecBL1y1E3Sno",

  authDomain: "socialsphere-b28b9.firebaseapp.com",

  projectId: "socialsphere-b28b9",

  storageBucket: "socialsphere-b28b9.firebasestorage.app",

  messagingSenderId: "1058162969184",

  appId: "1:1058162969184:web:de71e98fa4a3cc0ff59105",

  measurementId: "G-6T6THS6HTX"

};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let isLoginMode = true;

// === ĐIỀU HƯỚNG GIAO DIỆN ===
window.showView = (view) => {
    document.getElementById('home-view').classList.toggle('hidden', view !== 'home');
    document.getElementById('profile-view').classList.toggle('hidden', view !== 'profile');
    document.getElementById('tab-home').classList.toggle('active', view === 'home');
    document.getElementById('tab-profile').classList.toggle('active', view === 'profile');
    
    if (view === 'profile') loadUserPosts();
    else loadAllPosts();
};

window.toggleAuthMode = () => {
    isLoginMode = !isLoginMode;
    document.getElementById('reg-field').classList.toggle('hidden', isLoginMode);
    document.getElementById('btn-auth-submit').innerText = isLoginMode ? 'Đăng nhập' : 'Tạo tài khoản';
};

// === ĐĂNG BÀI MỚI ===
document.getElementById('btn-post').onclick = async () => {
    const text = document.getElementById('post-text').value;
    if (!text) return;
    try {
        const currentAvatar = document.getElementById('prof-avatar').src;
        await addDoc(collection(db, "posts"), {
            userId: auth.currentUser.uid,
            name: auth.currentUser.displayName || "Người dùng",
            avatar: currentAvatar,
            content: text,
            timestamp: new Date(),
            likes: [],      // Khởi tạo mảng like trống
            comments: []    // Khởi tạo mảng comment trống
        });
        document.getElementById('post-text').value = "";
    } catch (e) { alert("Lỗi đăng bài: " + e.message); }
};

// === TÍNH NĂNG LIKE ===
window.toggleLike = async (postId, isLiked) => {
    try {
        const postRef = doc(db, "posts", postId);
        if (isLiked) {
            // Nếu đã like -> Xóa UID khỏi mảng likes
            await updateDoc(postRef, { likes: arrayRemove(auth.currentUser.uid) });
        } else {
            // Nếu chưa like -> Thêm UID vào mảng likes
            await updateDoc(postRef, { likes: arrayUnion(auth.currentUser.uid) });
        }
    } catch (e) { console.error("Lỗi Like:", e); }
};

// === TÍNH NĂNG COMMENT ===
window.addComment = async (postId) => {
    const input = document.getElementById(`comment-input-${postId}`);
    const text = input.value.trim();
    if (!text) return;

    try {
        const postRef = doc(db, "posts", postId);
        const currentAvatar = document.getElementById('prof-avatar').src;
        
        // Thêm object comment vào mảng comments
        await updateDoc(postRef, {
            comments: arrayUnion({
                uid: auth.currentUser.uid,
                name: auth.currentUser.displayName || "Người dùng",
                avatar: currentAvatar,
                text: text
            })
        });
        input.value = ""; // Xóa text sau khi gửi
    } catch (e) { console.error("Lỗi Comment:", e); }
};

// Tập trung vào ô comment khi bấm nút "Bình luận"
window.focusComment = (postId) => {
    document.getElementById(`comment-input-${postId}`).focus();
};

// === TẢI VÀ HIỂN THỊ BÀI VIẾT ===
function loadAllPosts() {
    const q = query(collection(db, "posts"), orderBy("timestamp", "desc"));
    onSnapshot(q, (snap) => renderFeed(snap, 'news-feed'));
}

function loadUserPosts() {
    const q = query(collection(db, "posts"), where("userId", "==", auth.currentUser.uid), orderBy("timestamp", "desc"));
    onSnapshot(q, (snap) => renderFeed(snap, 'user-posts-feed'));
}

function renderFeed(snap, targetId) {
    const feed = document.getElementById(targetId);
    feed.innerHTML = "";
    snap.forEach(d => {
        const p = d.data();
        const postId = d.id;
        
        const likes = p.likes || [];
        const comments = p.comments || [];
        const isLiked = likes.includes(auth.currentUser?.uid);
        const likeColor = isLiked ? 'var(--fb-blue)' : 'var(--fb-gray)';

        // Render HTML cho danh sách comment
        let commentsHTML = '';
        comments.forEach(c => {
            commentsHTML += `
                <div class="comment-item">
                    <img src="${c.avatar || 'https://via.placeholder.com/30'}" class="circle-img" style="width:30px; height:30px;">
                    <div class="comment-bubble">
                        <strong>${c.name}</strong><br>
                        ${c.text}
                    </div>
                </div>`;
        });

        feed.innerHTML += `
            <div class="card post">
                <div class="post-top">
                    <img src="${p.avatar || 'https://via.placeholder.com/40'}" class="circle-img">
                    <div>
                        <div style="font-weight:bold">${p.name}</div>
                        <div style="font-size:12px; color:gray">Vừa xong</div>
                    </div>
                </div>
                <div style="margin: 10px 0; font-size: 15px;">${p.content}</div>
                
                <div class="post-stats">
                    <span><span class="material-icons color-blue" style="font-size:14px; vertical-align: middle;">thumb_up</span> ${likes.length}</span>
                    <span>${comments.length} bình luận</span>
                </div>
                <hr>
                
                <div class="post-actions">
                    <button onclick="window.toggleLike('${postId}', ${isLiked})" style="color: ${likeColor};">
                        <span class="material-icons">${isLiked ? 'thumb_up' : 'thumb_up_off_alt'}</span> Thích
                    </button>
                    <button onclick="window.focusComment('${postId}')">
                        <span class="material-icons">chat_bubble_outline</span> Bình luận
                    </button>
                    <button><span class="material-icons">share</span> Chia sẻ</button>
                </div>
                <hr>
                
                <div class="comments-section">
                    ${commentsHTML}
                    <div class="comment-input-box">
                        <img src="${document.getElementById('prof-avatar').src}" class="circle-img" style="width:32px; height:32px;">
                        <input type="text" id="comment-input-${postId}" placeholder="Viết bình luận..." onkeypress="if(event.key === 'Enter') window.addComment('${postId}')">
                        <button onclick="window.addComment('${postId}')"><span class="material-icons color-blue">send</span></button>
                    </div>
                </div>
            </div>`;
    });
}

// === CÁC TÍNH NĂNG PROFILE BẰNG LINK ===
window.updateAvatarLink = async () => {
    const currentImg = document.getElementById('prof-avatar').src;
    const newLink = prompt("Dán link ảnh mới vào đây:", currentImg);
    if (newLink && newLink !== currentImg) {
        try {
            await updateProfile(auth.currentUser, { photoURL: newLink });
            await updateDoc(doc(db, "users", auth.currentUser.uid), { photo: newLink });
        } catch (e) { alert("Lỗi cập nhật ảnh: " + e.message); }
    }
};

window.editProfile = async () => {
    const currentName = auth.currentUser.displayName || "Duy";
    const currentBio = document.getElementById('prof-bio').innerText;
    
    const newName = prompt("Họ và tên mới:", currentName);
    const newBio = prompt("Tiểu sử mới:", currentBio);

    if (newName || newBio) {
        try {
            const updateData = {};
            if (newName) {
                await updateProfile(auth.currentUser, { displayName: newName });
                updateData.name = newName;
            }
            if (newBio) updateData.bio = newBio;
            await updateDoc(doc(db, "users", auth.currentUser.uid), updateData);
        } catch (e) { alert("Lỗi: " + e.message); }
    }
};

// === XỬ LÝ AUTH & ĐĂNG XUẤT ===
document.getElementById('logout-btn').onclick = () => signOut(auth);

document.getElementById('btn-auth-submit').onclick = async () => {
    const email = document.getElementById('auth-email').value;
    const pass = document.getElementById('auth-password').value;
    const name = document.getElementById('reg-name').value;

    try {
        if (!isLoginMode) {
            const res = await createUserWithEmailAndPassword(auth, email, pass);
            await updateProfile(res.user, { displayName: name });
            await setDoc(doc(db, "users", res.user.uid), { uid: res.user.uid, name, photo: "https://via.placeholder.com/150", bio: "" });
        } else {
            await signInWithEmailAndPassword(auth, email, pass);
        }
    } catch (e) { alert("Lỗi: " + e.message); }
};

// Lắng nghe trạng thái đăng nhập
onAuthStateChanged(auth, (user) => {
    if (user) {
        document.getElementById('auth-view').classList.add('hidden');
        document.getElementById('app-layout').classList.remove('hidden');
        document.getElementById('main-nav').classList.remove('hidden');
        
        onSnapshot(doc(db, "users", user.uid), (d) => {
            const data = d.data();
            if (data) {
                const img = data.photo || "https://via.placeholder.com/150";
                document.getElementById('nav-avatar').src = img;
                document.getElementById('side-avatar').src = img;
                document.getElementById('prof-avatar').src = img;
                document.getElementById('post-input-avatar').src = img;
                document.getElementById('prof-name-display').innerText = data.name || "Duy";
                document.getElementById('side-name').innerText = data.name || "Duy";
                document.getElementById('prof-bio').innerText = data.bio || "Chưa có tiểu sử";
            }
        });
        window.showView('home');
    } else {
        document.getElementById('auth-view').classList.remove('hidden');
        document.getElementById('app-layout').classList.add('hidden');
        document.getElementById('main-nav').classList.add('hidden');
    }
});