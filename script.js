// ===== CONFIGURACIÓN DE FIREBASE =====
// IMPORTANTE: Reemplaza estos valores con tu configuración de Firebase
const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "TU_PROJECT_ID.firebaseapp.com",
    projectId: "TU_PROJECT_ID",
    storageBucket: "TU_PROJECT_ID.appspot.com",
    messagingSenderId: "TU_MESSAGING_SENDER_ID",
    appId: "TU_APP_ID"
};

// Inicializar Firebase
let db, auth;
try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    auth = firebase.auth();
    console.log('Firebase inicializado correctamente');
} catch (error) {
    console.error('Error al inicializar Firebase:', error);
}

// ===== ESTADO DE LA APLICACIÓN =====
const appState = {
    currentView: 'home',
    isLoggedIn: false,
    currentUser: null,
    rutas: [],
    reservas: [],
    rutasDisponibles: [
        { id: 'ruta1', origen: 'Residencia Norte', destino: 'Campus Central', horaSalida: '07:00', precio: 15, capacidad: 45 },
        { id: 'ruta2', origen: 'Residencia Norte', destino: 'Campus Central', horaSalida: '08:30', precio: 15, capacidad: 45 },
        { id: 'ruta3', origen: 'Residencia Sur', destino: 'Campus Central', horaSalida: '07:15', precio: 18, capacidad: 40 },
        { id: 'ruta4', origen: 'Residencia Este', destino: 'Campus Medicina', horaSalida: '07:30', precio: 20, capacidad: 35 },
        { id: 'ruta5', origen: 'Campus Central', destino: 'Residencia Norte', horaSalida: '18:00', precio: 15, capacidad: 45 },
        { id: 'ruta6', origen: 'Campus Central', destino: 'Residencia Sur', horaSalida: '18:30', precio: 18, capacidad: 40 }
    ]
};

// ===== ELEMENTOS DEL DOM =====
const elements = {
    views: document.querySelectorAll('.view'),
    navLinks: document.querySelectorAll('nav a[data-view]'),
    loginBtn: document.getElementById('login-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    userInfo: document.getElementById('user-info'),
    userName: document.getElementById('user-name'),
    loginModal: document.getElementById('login-modal'),
    loginForm: document.getElementById('login-form'),
    registerForm: document.getElementById('register-form'),
    modalClose: document.querySelector('.modal-close'),
    showRegister: document.getElementById('show-register'),
    showLogin: document.getElementById('show-login'),
    mobileMenuBtn: document.getElementById('mobile-menu-btn'),
    mobileNav: document.getElementById('mobile-nav'),
    origenSelect: document.getElementById('origen-select'),
    destinoSelect: document.getElementById('destino-select'),
    fechaInput: document.getElementById('fecha-input'),
    rutasContainer: document.getElementById('rutas-container'),
    reservasContainer: document.getElementById('reservas-container'),
    contactoForm: document.getElementById('contacto-form')
};

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    populateSelects();
    setMinDate();
    checkAuthState();
});

function initializeApp() {
    switchView('home');
    buscarRutas();
}

function setupEventListeners() {
    // Navegación
    elements.navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const view = e.target.dataset.view;
            switchView(view);
            if (elements.mobileNav.classList.contains('active')) {
                elements.mobileNav.classList.remove('active');
            }
        });
    });

    // Botones CTA
    document.querySelectorAll('[data-view]').forEach(btn => {
        if (!btn.matches('nav a')) {
            btn.addEventListener('click', (e) => {
                const view = e.target.dataset.view || e.currentTarget.dataset.view;
                switchView(view);
            });
        }
    });

    // Menú móvil
    elements.mobileMenuBtn.addEventListener('click', () => {
        elements.mobileNav.classList.toggle('active');
    });

    // Modal de login
    elements.loginBtn.addEventListener('click', () => {
        elements.loginModal.classList.add('active');
    });

    elements.modalClose.addEventListener('click', () => {
        elements.loginModal.classList.remove('active');
    });

    elements.loginModal.addEventListener('click', (e) => {
        if (e.target === elements.loginModal) {
            elements.loginModal.classList.remove('active');
        }
    });

    // Cambiar entre login y registro
    elements.showRegister.addEventListener('click', (e) => {
        e.preventDefault();
        elements.loginForm.style.display = 'none';
        elements.registerForm.style.display = 'block';
        document.getElementById('modal-title').textContent = 'Crear Cuenta';
    });

    elements.showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        elements.registerForm.style.display = 'none';
        elements.loginForm.style.display = 'block';
        document.getElementById('modal-title').textContent = 'Iniciar Sesión';
    });

    // Formularios de autenticación
    elements.loginForm.addEventListener('submit', handleLogin);
    elements.registerForm.addEventListener('submit', handleRegister);
    elements.logoutBtn.addEventListener('click', handleLogout);

    // Búsqueda de rutas
    elements.origenSelect.addEventListener('change', buscarRutas);
    elements.destinoSelect.addEventListener('change', buscarRutas);
    elements.fechaInput.addEventListener('change', buscarRutas);

    // Formulario de contacto
    elements.contactoForm.addEventListener('submit', handleContacto);
}

// ===== NAVEGACIÓN =====
function switchView(viewName) {
    appState.currentView = viewName;
    
    elements.views.forEach(view => {
        view.classList.remove('active');
    });
    
    const targetView = document.getElementById(`${viewName}-view`);
    if (targetView) {
        targetView.classList.add('active');
    }

    elements.navLinks.forEach(link => {
        link.style.opacity = link.dataset.view === viewName ? '1' : '0.8';
    });

    if (viewName === 'reservas') {
        renderReservas();
    }
}

// ===== AUTENTICACIÓN =====
function checkAuthState() {
    if (auth) {
        auth.onAuthStateChanged(user => {
            if (user) {
                setUserLoggedIn(user);
                cargarReservas(user.uid);
            } else {
                setUserLoggedOut();
            }
        });
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        if (auth) {
            const userCredential = await auth.signInWithEmailAndPassword(email, password);
            setUserLoggedIn(userCredential.user);
            elements.loginModal.classList.remove('active');
            elements.loginForm.reset();
            showNotification('¡Bienvenido de vuelta!', 'success');
        } else {
            // Modo demo sin Firebase
            const demoUser = { uid: 'demo-' + Date.now(), email: email, displayName: email.split('@')[0] };
            setUserLoggedIn(demoUser);
            elements.loginModal.classList.remove('active');
            elements.loginForm.reset();
            showNotification('Sesión iniciada (Modo Demo)', 'success');
        }
    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        showNotification('Error al iniciar sesión: ' + error.message, 'error');
    }
}

async function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    try {
        if (auth) {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            await userCredential.user.updateProfile({ displayName: name });
            
            // Guardar perfil en Firestore
            await db.collection('usuarios').doc(userCredential.user.uid).set({
                nombre: name,
                email: email,
                fechaRegistro: firebase.firestore.FieldValue.serverTimestamp()
            });

            setUserLoggedIn(userCredential.user);
            elements.loginModal.classList.remove('active');
            elements.registerForm.reset();
            showNotification('¡Cuenta creada exitosamente!', 'success');
        } else {
            // Modo demo sin Firebase
            const demoUser = { uid: 'demo-' + Date.now(), email: email, displayName: name };
            setUserLoggedIn(demoUser);
            elements.loginModal.classList.remove('active');
            elements.registerForm.reset();
            showNotification('Cuenta creada (Modo Demo)', 'success');
        }
    } catch (error) {
        console.error('Error al registrarse:', error);
        showNotification('Error al crear cuenta: ' + error.message, 'error');
    }
}

async function handleLogout() {
    try {
        if (auth) {
            await auth.signOut();
        }
        setUserLoggedOut();
        switchView('home');
        showNotification('Sesión cerrada correctamente', 'success');
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
}

function setUserLoggedIn(user) {
    appState.isLoggedIn = true;
    appState.currentUser = user;
    elements.loginBtn.style.display = 'none';
    elements.userInfo.style.display = 'flex';
    elements.userName.textContent = user.displayName || user.email.split('@')[0];
}

function setUserLoggedOut() {
    appState.isLoggedIn = false;
    appState.currentUser = null;
    appState.reservas = [];
    elements.loginBtn.style.display = 'block';
    elements.userInfo.style.display = 'none';
}

// ===== RUTAS =====
function populateSelects() {
    const origenes = [...new Set(appState.rutasDisponibles.map(r => r.origen))];
    const destinos = [...new Set(appState.rutasDisponibles.map(r => r.destino))];

    origenes.forEach(origen => {
        const option = document.createElement('option');
        option.value = origen;
        option.textContent = origen;
        elements.origenSelect.appendChild(option);
    });

    destinos.forEach(destino => {
        const option = document.createElement('option');
        option.value = destino;
        option.textContent = destino;
        elements.destinoSelect.appendChild(option);
    });
}

function setMinDate() {
    const today = new Date().toISOString().split('T')[0];
    elements.fechaInput.value = today;
    elements.fechaInput.min = today;
}

async function buscarRutas() {
    const origen = elements.origenSelect.value;
    const destino = elements.destinoSelect.value;
    const fecha = elements.fechaInput.value;

    let rutasFiltradas = appState.rutasDisponibles;

    if (origen) {
        rutasFiltradas = rutasFiltradas.filter(r => r.origen === origen);
    }

    if (destino) {
        rutasFiltradas = rutasFiltradas.filter(r => r.destino === destino);
    }

    appState.rutas = rutasFiltradas;
    renderRutas();
}

function renderRutas() {
    if (appState.rutas.length === 0) {
        elements.rutasContainer.innerHTML = `
            <div class="empty-state">
                <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 6h18M3 10h18M8 14h.01M16 14h.01M6 18h12a2 2 0 002-2V8a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                </svg>
                <p style="font-size: 1.2rem; margin-bottom: 1rem;">No hay rutas disponibles</p>
                <p>Intenta cambiar los criterios de búsqueda</p>
            </div>
        `;
        return;
    }

    elements.rutasContainer.innerHTML = appState.rutas.map(ruta => `
        <div class="ruta-card">
            <div class="ruta-header">
                <div>
                    <div class="ruta-title">
                        ${ruta.origen} → ${ruta.destino}
                    </div>
                    <div class="ruta-details">
                        🕐 Salida: ${ruta.horaSalida} | 💺 ${ruta.capacidad} asientos disponibles
                    </div>
                </div>
            </div>
            <div class="ruta-footer">
                <div>
                    <div class="ruta-price">Bs. ${ruta.precio}</div>
                    <div class="ruta-price-label">por persona</div>
                </div>
                <button class="btn-primary" onclick="reservarRuta('${ruta.id}')">
                    Reservar
                </button>
            </div>
        </div>
    `).join('');
}

async function reservarRuta(rutaId) {
    if (!appState.isLoggedIn) {
        showNotification('Debes iniciar sesión para reservar', 'error');
        elements.loginModal.classList.add('active');
        return;
    }

    const ruta = appState.rutasDisponibles.find(r => r.id === rutaId);
    const fecha = elements.fechaInput.value;

    if (!ruta) return;

    try {
        const nuevaReserva = {
            usuarioId: appState.currentUser.uid,
            rutaId: ruta.id,
            origen: ruta.origen,
            destino: ruta.destino,
            horaSalida: ruta.horaSalida,
            precio: ruta.precio,
            fecha: fecha,
            estado: 'Confirmada',
            fechaReserva: new Date().toISOString()
        };

        if (db) {
            // Guardar en Firestore
            const docRef = await db.collection('reservas').add(nuevaReserva);
            nuevaReserva.id = docRef.id;
        } else {
            // Modo demo sin Firebase
            nuevaReserva.id = 'reserva-' + Date.now();
        }

        appState.reservas.push(nuevaReserva);
        showNotification('¡Reserva realizada con éxito!', 'success');
        switchView('reservas');
    } catch (error) {
        console.error('Error al reservar:', error);
        showNotification('Error al realizar la reserva', 'error');
    }
}

// ===== RESERVAS =====
async function cargarReservas(userId) {
    if (!db) {
        // Modo demo
        return;
    }

    try {
        const snapshot = await db.collection('reservas')
            .where('usuarioId', '==', userId)
            .orderBy('fechaReserva', 'desc')
            .get();

        appState.reservas = [];
        snapshot.forEach(doc => {
            appState.reservas.push({ id: doc.id, ...doc.data() });
        });

        if (appState.currentView === 'reservas') {
            renderReservas();
        }
    } catch (error) {
        console.error('Error al cargar reservas:', error);
    }
}

function renderReservas() {
    if (!appState.isLoggedIn) {
        elements.reservasContainer.innerHTML = `
            <div class="empty-state">
                <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z"/>
                </svg>
                <p style="font-size: 1.2rem; margin-bottom: 1rem;">Debes iniciar sesión</p>
                <p>Inicia sesión para ver tus reservas</p>
                <button class="btn-primary" style="margin-top: 1rem;" onclick="document.getElementById('login-modal').classList.add('active')">
                    Iniciar Sesión
                </button>
            </div>
        `;
        return;
    }

    if (appState.reservas.length === 0) {
        elements.reservasContainer.innerHTML = `
            <div class="empty-state">
                <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M3 6h18M3 10h18M8 14h.01M16 14h.01M6 18h12a2 2 0 002-2V8a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                </svg>
                <p style="font-size: 1.2rem; margin-bottom: 1rem;">No tienes reservas activas</p>
                <p>Explora nuestras rutas y haz tu primera reserva</p>
                <button class="btn-primary" style="margin-top: 1rem;" onclick="switchView('rutas')">
                    Explorar Rutas
                </button>
            </div>
        `;
        return;
    }

    elements.reservasContainer.innerHTML = appState.reservas.map(reserva => `
        <div class="reserva-card">
            <div class="reserva-header">
                <div class="reserva-title">${reserva.origen} → ${reserva.destino}</div>
                <span class="reserva-status">${reserva.estado}</span>
            </div>
            <div class="reserva-details">
                <p>📅 Fecha: ${reserva.fecha}</p>
                <p>🕐 Hora de salida: ${reserva.horaSalida}</p>
                <p style="color: #FF6600; font-weight: 600;">💰 Precio: Bs. ${reserva.precio}</p>
            </div>
            <button class="btn-cancel" onclick="cancelarReserva('${reserva.id}')">
                Cancelar Reserva
            </button>
        </div>
    `).join('');
}

async function cancelarReserva(reservaId) {
    if (!confirm('¿Estás seguro de que deseas cancelar esta reserva?')) {
        return;
    }

    try {
        if (db) {
            await db.collection('reservas').doc(reservaId).delete();
        }

        appState.reservas = appState.reservas.filter(r => r.id !== reservaId);
        renderReservas();
        showNotification('Reserva cancelada correctamente', 'success');
    } catch (error) {
        console.error('Error al cancelar reserva:', error);
        showNotification('Error al cancelar la reserva', 'error');
    }
}

// ===== CONTACTO =====
function handleContacto(e) {
    e.preventDefault();
    showNotification('¡Mensaje enviado! Te responderemos pronto.', 'success');
    elements.contactoForm.reset();
}

// ===== UTILIDADES =====
function showNotification(message, type = 'info') {
    // Crear elemento de notificación
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background-color: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 3000;
        animation: slideIn 0.3s ease-out;
        max-width: 350px;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Añadir estilos de animación
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);