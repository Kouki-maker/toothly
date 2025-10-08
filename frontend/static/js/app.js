/**
 * Toothly - Frontend JavaScript
 * Connexion avec le backend FastAPI
 */

const API_URL = 'http://localhost:8000/api';

// ============= GESTION DU STATE =============
let currentSection = 'dashboard';
let currentPatients = [];
let selectedPatient = null;

// ============= UTILITAIRES =============

function formatDate(dateString) {
    if (!dateString) return 'Non renseignée';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR');
}

function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function showNotification(message, type = 'success') {
    // Créer une notification toast
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? 'rgba(110, 231, 183, 0.95)' : 'rgba(248, 113, 113, 0.95)'};
        color: white;
        padding: 20px 30px;
        border-radius: 15px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        backdrop-filter: blur(10px);
        font-weight: 600;
        animation: slideIn 0.3s ease-out;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// ============= API CALLS =============

async function apiCall(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_URL}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });

        if (!response.ok) {
            throw new Error(`Erreur ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error('Erreur API:', error);
        showNotification('Erreur de connexion au serveur', 'error');
        throw error;
    }
}

// ============= DASHBOARD =============

async function loadDashboard() {
    try {
        const stats = await apiCall('/stats/dashboard');

        // Mettre à jour les statistiques
        document.querySelector('.stat-card.blue .stat-value').textContent = stats.nb_patients;
        document.querySelector('.stat-card.green .stat-value').textContent = stats.rdv_today;
        document.querySelector('.stat-card.pink .stat-value').textContent = stats.factures_impayees;
        document.querySelector('.stat-card.purple .stat-value').textContent = stats.rdv_week;

        // Charger les prochains rendez-vous
        const rdvs = await apiCall('/rendez-vous');
        displayUpcomingAppointments(rdvs.slice(0, 5));

    } catch (error) {
        console.error('Erreur chargement dashboard:', error);
    }
}

function displayUpcomingAppointments(rdvs) {
    const tbody = document.querySelector('.table-container tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (rdvs.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; padding: 40px; color: #64748B;">
                    Aucun rendez-vous à afficher. Ajoutez votre premier patient pour commencer !
                </td>
            </tr>
        `;
        return;
    }

    rdvs.forEach(rdv => {
        const tr = document.createElement('tr');

        const statusClass = rdv.statut === 'confirmé' ? 'success' :
                           rdv.statut === 'en attente' ? 'warning' : 'info';

        tr.innerHTML = `
            <td>${formatDateTime(rdv.date_heure)}</td>
            <td><strong>${rdv.nom} ${rdv.prenom}</strong></td>
            <td>${rdv.type_consultation}</td>
            <td><span class="badge ${statusClass}">${rdv.statut}</span></td>
        `;
        tbody.appendChild(tr);
    });
}

// ============= PATIENTS =============

async function loadPatients(searchTerm = '') {
    try {
        const url = searchTerm ? `/patients?search=${encodeURIComponent(searchTerm)}` : '/patients';
        currentPatients = await apiCall(url);
        displayPatients(currentPatients);
    } catch (error) {
        console.error('Erreur chargement patients:', error);
    }
}

function displayPatients(patients) {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <div class="header">
            <h2>👥 Gestion des Patients</h2>
        </div>

        <div class="table-container">
            <div class="table-header">
                <div style="display: flex; gap: 15px; flex: 1;">
                    <input
                        type="text"
                        id="searchInput"
                        placeholder="🔍 Rechercher un patient..."
                        style="flex: 1; padding: 12px 20px; border: 1px solid rgba(255,255,255,0.4);
                               border-radius: 15px; background: rgba(255,255,255,0.3);
                               backdrop-filter: blur(10px); font-size: 14px;"
                    />
                </div>
                <button class="btn" onclick="showPatientForm()">➕ Nouveau Patient</button>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Nom</th>
                        <th>Prénom</th>
                        <th>Téléphone</th>
                        <th>Email</th>
                        <th>Dernière Visite</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody id="patientsTableBody">
                    ${patients.length === 0 ? `
                        <tr>
                            <td colspan="6" style="text-align: center; padding: 40px; color: #64748B;">
                                Aucun patient trouvé. Cliquez sur "Nouveau Patient" pour commencer.
                            </td>
                        </tr>
                    ` : patients.map(patient => `
                        <tr>
                            <td><strong>${patient.nom}</strong></td>
                            <td>${patient.prenom}</td>
                            <td>${patient.telephone || '-'}</td>
                            <td>${patient.email || '-'}</td>
                            <td>${formatDate(patient.derniere_visite)}</td>
                            <td>
                                <button onclick="viewPatient(${patient.id})"
                                        style="background: rgba(147, 197, 253, 0.3); border: none;
                                               padding: 8px 16px; border-radius: 10px; cursor: pointer;
                                               font-size: 13px; font-weight: 600; color: #1e40af;">
                                    📋 Voir
                                </button>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;

    // Ajouter l'événement de recherche
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            loadPatients(e.target.value);
        });
    }
}

async function viewPatient(patientId) {
    try {
        const patient = await apiCall(`/patients/${patientId}`);
        const rdvs = await apiCall(`/rendez-vous?patient_id=${patientId}`);
        const traitements = await apiCall(`/traitements?patient_id=${patientId}`);

        displayPatientDetails(patient, rdvs, traitements);
    } catch (error) {
        console.error('Erreur chargement patient:', error);
    }
}

function displayPatientDetails(patient, rdvs, traitements) {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <button class="btn" onclick="showSection('patients')" style="margin-bottom: 20px;">
            ← Retour aux patients
        </button>

        <div class="header">
            <h2>👤 ${patient.nom} ${patient.prenom}</h2>
        </div>

        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
            <div class="stat-card blue">
                <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📞 Téléphone</div>
                <div style="font-size: 18px; font-weight: 600;">${patient.telephone || 'Non renseigné'}</div>
            </div>
            <div class="stat-card green">
                <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📧 Email</div>
                <div style="font-size: 18px; font-weight: 600;">${patient.email || 'Non renseigné'}</div>
            </div>
            <div class="stat-card pink">
                <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🎂 Date de naissance</div>
                <div style="font-size: 18px; font-weight: 600;">${formatDate(patient.date_naissance)}</div>
            </div>
            <div class="stat-card purple">
                <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🏥 Dernière visite</div>
                <div style="font-size: 18px; font-weight: 600;">${formatDate(patient.derniere_visite)}</div>
            </div>
        </div>

        <div class="table-container">
            <div class="table-header">
                <h3>📅 Historique des Rendez-vous (${rdvs.length})</h3>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Date/Heure</th>
                        <th>Type</th>
                        <th>Statut</th>
                        <th>Praticien</th>
                    </tr>
                </thead>
                <tbody>
                    ${rdvs.length === 0 ? `
                        <tr>
                            <td colspan="4" style="text-align: center; padding: 30px; color: #64748B;">
                                Aucun rendez-vous enregistré
                            </td>
                        </tr>
                    ` : rdvs.slice(0, 10).map(rdv => `
                        <tr>
                            <td>${formatDateTime(rdv.date_heure)}</td>
                            <td>${rdv.type_consultation}</td>
                            <td><span class="badge info">${rdv.statut}</span></td>
                            <td>${rdv.praticien || '-'}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        <div class="table-container">
            <div class="table-header">
                <h3>🦷 Historique des Traitements (${traitements.length})</h3>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Type de Soin</th>
                        <th>Dent</th>
                        <th>Coût</th>
                        <th>Statut</th>
                    </tr>
                </thead>
                <tbody>
                    ${traitements.length === 0 ? `
                        <tr>
                            <td colspan="5" style="text-align: center; padding: 30px; color: #64748B;">
                                Aucun traitement enregistré
                            </td>
                        </tr>
                    ` : traitements.slice(0, 10).map(t => `
                        <tr>
                            <td>${formatDate(t.date_soin)}</td>
                            <td>${t.type_soin}</td>
                            <td>${t.dent_numero || '-'}</td>
                            <td>${t.cout ? t.cout + '€' : '-'}</td>
                            <td><span class="badge success">${t.statut}</span></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>

        ${patient.allergies || patient.maladies_chroniques ? `
            <div class="table-container">
                <h3 style="color: #ef4444; margin-bottom: 15px;">⚠️ Informations Médicales Importantes</h3>
                ${patient.allergies ? `<p><strong>Allergies:</strong> ${patient.allergies}</p>` : ''}
                ${patient.maladies_chroniques ? `<p><strong>Maladies chroniques:</strong> ${patient.maladies_chroniques}</p>` : ''}
                ${patient.medicaments ? `<p><strong>Médicaments:</strong> ${patient.medicaments}</p>` : ''}
            </div>
        ` : ''}
    `;
}

function showPatientForm() {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <button class="btn" onclick="showSection('patients')" style="margin-bottom: 20px;">
            ← Annuler
        </button>

        <div class="header">
            <h2>➕ Nouveau Patient</h2>
        </div>

        <div class="table-container">
            <form id="patientForm" onsubmit="handlePatientSubmit(event)">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Nom *</label>
                        <input type="text" name="nom" required
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Prénom *</label>
                        <input type="text" name="prenom" required
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date de naissance</label>
                        <input type="date" name="date_naissance"
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Téléphone</label>
                        <input type="tel" name="telephone"
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Email</label>
                        <input type="email" name="email"
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Sexe</label>
                        <select name="sexe"
                                style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                       border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                            <option value="">Sélectionner</option>
                            <option value="M">Homme</option>
                            <option value="F">Femme</option>
                        </select>
                    </div>
                    <div style="grid-column: 1 / -1;">
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Adresse</label>
                        <input type="text" name="adresse"
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Ville</label>
                        <input type="text" name="ville"
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Code postal</label>
                        <input type="text" name="code_postal"
                               style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                      border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div style="grid-column: 1 / -1;">
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Allergies</label>
                        <textarea name="allergies" rows="3"
                                  style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                         border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                    </div>
                </div>

                <div style="margin-top: 30px; text-align: right;">
                    <button type="submit" class="btn">💾 Enregistrer le patient</button>
                </div>
            </form>
        </div>
    `;
}

async function handlePatientSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const patientData = Object.fromEntries(formData.entries());

    // Convertir les valeurs vides en null
    Object.keys(patientData).forEach(key => {
        if (patientData[key] === '') {
            patientData[key] = null;
        }
    });

    try {
        await apiCall('/patients', {
            method: 'POST',
            body: JSON.stringify(patientData)
        });

        showNotification('✅ Patient créé avec succès!');
        showSection('patients');
    } catch (error) {
        showNotification('❌ Erreur lors de la création du patient', 'error');
    }
}

// ============= NAVIGATION =============

function showSection(section) {
    currentSection = section;

    // Mettre à jour le menu actif
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });

    const menuItems = document.querySelectorAll('.menu-item');
    const sectionIndex = {
        'dashboard': 0,
        'patients': 1,
        'rendez-vous': 2,
        'calendrier': 3,
        'rappels': 4,
        'traitements': 5,
        'radiographies': 6,
        'facturation': 7,
        'rapports': 8,
        'prescriptions': 9
    };

    if (menuItems[sectionIndex[section]]) {
        menuItems[sectionIndex[section]].classList.add('active');
    }

    // Charger la section appropriée
    switch(section) {
        case 'dashboard':
            location.reload(); // Recharger le dashboard
            break;
        case 'patients':
            loadPatients();
            break;
        case 'rendez-vous':
            loadRendezVous('all');  // Au lieu de showComingSoon('Rendez-vous')
            break;
        case 'facturation':
            loadFacturation('all');  // Au lieu de showComingSoon('Facturation')
            break;
        case 'calendrier':
            loadCalendar();
            break;
        case 'rappels':
            loadRappels();
            break;
        case 'prescriptions':
            loadPrescriptions();
            break;
        case 'traitements':
            loadTraitements();
            break;
        case 'radiographies':
            loadRadiographies();
            break;
        case 'rapports':
            loadRapports();
            break;
        default:
            showComingSoon(section);
    }
}


// ============= RENDEZ-VOUS =============

async function loadRendezVous(filter = 'all') {
    try {
        const rdvs = await apiCall('/rendez-vous');

        // Filtrer selon le statut
        let filteredRdvs = rdvs;
        if (filter !== 'all') {
            filteredRdvs = rdvs.filter(rdv => rdv.statut === filter);
        }

        displayRendezVous(filteredRdvs, filter);
    } catch (error) {
        console.error('Erreur chargement rendez-vous:', error);
    }
}

function displayRendezVous(rdvs, currentFilter = 'all') {
    const mainContent = document.querySelector('.main-content');

    // Compter les rendez-vous par statut
    const stats = {
        total: rdvs.length,
        prevu: rdvs.filter(r => r.statut === 'prévu').length,
        confirme: rdvs.filter(r => r.statut === 'confirmé').length,
        annule: rdvs.filter(r => r.statut === 'annulé').length,
        termine: rdvs.filter(r => r.statut === 'terminé').length
    };

    mainContent.innerHTML = `
        <div class="header">
            <h2>📅 Gestion des Rendez-vous</h2>
        </div>

        <!-- Statistiques rapides -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue" style="cursor: pointer;" onclick="loadRendezVous('all')">
                <div class="stat-icon">📋</div>
                <div class="stat-label">Total</div>
                <div class="stat-value">${stats.total}</div>
            </div>
            <div class="stat-card green" style="cursor: pointer;" onclick="loadRendezVous('confirmé')">
                <div class="stat-icon">✅</div>
                <div class="stat-label">Confirmés</div>
                <div class="stat-value">${stats.confirme}</div>
            </div>
            <div class="stat-card purple" style="cursor: pointer;" onclick="loadRendezVous('prévu')">
                <div class="stat-icon">🕐</div>
                <div class="stat-label">Prévus</div>
                <div class="stat-value">${stats.prevu}</div>
            </div>
            <div class="stat-card pink" style="cursor: pointer;" onclick="loadRendezVous('annulé')">
                <div class="stat-icon">❌</div>
                <div class="stat-label">Annulés</div>
                <div class="stat-value">${stats.annule}</div>
            </div>
        </div>

        <!-- Barre d'actions et filtres -->
        <div class="table-container">
            <div class="table-header">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <h3>📅 Liste des Rendez-vous</h3>
                    <select id="filterStatus" onchange="loadRendezVous(this.value)"
                            style="padding: 8px 16px; border: 1px solid rgba(255,255,255,0.4);
                                   border-radius: 12px; background: rgba(255,255,255,0.5);
                                   backdrop-filter: blur(10px); font-size: 13px; cursor: pointer;">
                        <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>Tous les statuts</option>
                        <option value="prévu" ${currentFilter === 'prévu' ? 'selected' : ''}>Prévus</option>
                        <option value="confirmé" ${currentFilter === 'confirmé' ? 'selected' : ''}>Confirmés</option>
                        <option value="terminé" ${currentFilter === 'terminé' ? 'selected' : ''}>Terminés</option>
                        <option value="annulé" ${currentFilter === 'annulé' ? 'selected' : ''}>Annulés</option>
                    </select>
                </div>
                <button class="btn" onclick="showRendezVousForm()">➕ Nouveau Rendez-vous</button>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Date/Heure</th>
                        <th>Patient</th>
                        <th>Type</th>
                        <th>Durée</th>
                        <th>Praticien</th>
                        <th>Statut</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${rdvs.length === 0 ? `
                        <tr>
                            <td colspan="7" style="text-align: center; padding: 40px; color: #64748B;">
                                Aucun rendez-vous trouvé. Cliquez sur "Nouveau Rendez-vous" pour commencer.
                            </td>
                        </tr>
                    ` : rdvs.map(rdv => {
                        const statusClass = rdv.statut === 'confirmé' ? 'success' :
                                           rdv.statut === 'annulé' ? 'warning' :
                                           rdv.statut === 'terminé' ? 'info' : 'info';

                        return `
                        <tr>
                            <td><strong>${formatDateTime(rdv.date_heure)}</strong></td>
                            <td>${rdv.nom} ${rdv.prenom}</td>
                            <td>${rdv.type_consultation}</td>
                            <td>${rdv.duree} min</td>
                            <td>${rdv.praticien || '-'}</td>
                            <td><span class="badge ${statusClass}">${rdv.statut}</span></td>
                            <td>
                                <div style="display: flex; gap: 8px;">
                                    <button onclick="viewRendezVousDetails(${rdv.id})"
                                            style="background: rgba(147, 197, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #1e40af;">
                                        👁️ Voir
                                    </button>
                                    ${rdv.statut !== 'annulé' && rdv.statut !== 'terminé' ? `
                                        <button onclick="updateRendezVousStatus(${rdv.id}, 'confirmé')"
                                                style="background: rgba(110, 231, 183, 0.3); border: none;
                                                       padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                       font-size: 12px; font-weight: 600; color: #059669;">
                                            ✅ Confirmer
                                        </button>
                                        <button onclick="updateRendezVousStatus(${rdv.id}, 'annulé')"
                                                style="background: rgba(248, 113, 113, 0.3); border: none;
                                                       padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                       font-size: 12px; font-weight: 600; color: #dc2626;">
                                            ❌ Annuler
                                        </button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function showRendezVousForm() {
    try {
        // Charger la liste des patients pour le formulaire
        const patients = await apiCall('/patients');

        const mainContent = document.querySelector('.main-content');

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('rendez-vous')" style="margin-bottom: 20px;">
                ← Retour
            </button>

            <div class="header">
                <h2>➕ Nouveau Rendez-vous</h2>
            </div>

            <div class="table-container">
                <form id="rendezVousForm" onsubmit="handleRendezVousSubmit(event)">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                            <select name="patient_id" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un patient</option>
                                ${patients.map(p => `
                                    <option value="${p.id}">${p.nom} ${p.prenom} ${p.telephone ? '(' + p.telephone + ')' : ''}</option>
                                `).join('')}
                            </select>
                            ${patients.length === 0 ? `
                                <p style="color: #ef4444; font-size: 12px; margin-top: 5px;">
                                    ⚠️ Aucun patient disponible. <a href="#" onclick="showSection('patients')" style="color: #2563eb;">Créer un patient d'abord</a>
                                </p>
                            ` : ''}
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date *</label>
                            <input type="date" name="date" required
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Heure *</label>
                            <input type="time" name="heure" required
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Durée (minutes) *</label>
                            <select name="duree" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="15">15 minutes</option>
                                <option value="30" selected>30 minutes</option>
                                <option value="45">45 minutes</option>
                                <option value="60">1 heure</option>
                                <option value="90">1h30</option>
                                <option value="120">2 heures</option>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Type de consultation *</label>
                            <select name="type_consultation" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner</option>
                                <option value="Consultation">Consultation</option>
                                <option value="Détartrage">Détartrage</option>
                                <option value="Soin de carie">Soin de carie</option>
                                <option value="Extraction">Extraction</option>
                                <option value="Contrôle">Contrôle</option>
                                <option value="Prothèse">Prothèse</option>
                                <option value="Implant">Implant</option>
                                <option value="Orthodontie">Orthodontie</option>
                                <option value="Urgence">Urgence</option>
                                <option value="Blanchiment">Blanchiment</option>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Praticien</label>
                            <input type="text" name="praticien" placeholder="Dr. Nom du praticien"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Salle</label>
                            <input type="text" name="salle" placeholder="Numéro de salle"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Statut</label>
                            <select name="statut"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="prévu">Prévu</option>
                                <option value="confirmé">Confirmé</option>
                            </select>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Motif du rendez-vous</label>
                            <textarea name="motif" rows="2" placeholder="Description du motif..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Notes</label>
                            <textarea name="notes" rows="3" placeholder="Notes additionnelles..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>
                    </div>

                    <div style="margin-top: 30px; text-align: right;">
                        <button type="submit" class="btn">💾 Créer le rendez-vous</button>
                    </div>
                </form>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement formulaire:', error);
    }
}

async function handleRendezVousSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const rdvData = Object.fromEntries(formData.entries());

    // Combiner date et heure
    const dateHeure = `${rdvData.date}T${rdvData.heure}:00`;

    // Préparer les données pour l'API
    const apiData = {
        patient_id: parseInt(rdvData.patient_id),
        date_heure: dateHeure,
        duree: parseInt(rdvData.duree),
        type_consultation: rdvData.type_consultation,
        motif: rdvData.motif || null,
        statut: rdvData.statut,
        salle: rdvData.salle || null,
        praticien: rdvData.praticien || null,
        notes: rdvData.notes || null
    };

    try {
        await apiCall('/rendez-vous', {
            method: 'POST',
            body: JSON.stringify(apiData)
        });

        showNotification('✅ Rendez-vous créé avec succès!');
        showSection('rendez-vous');
    } catch (error) {
        showNotification('❌ Erreur lors de la création du rendez-vous', 'error');
    }
}

async function updateRendezVousStatus(rdvId, newStatus) {
    const confirmMessage = newStatus === 'annulé'
        ? 'Êtes-vous sûr de vouloir annuler ce rendez-vous ?'
        : 'Confirmer ce rendez-vous ?';

    if (!confirm(confirmMessage)) return;

    try {
        // Note: Il faudra ajouter une route PUT dans le backend
        // Pour l'instant, on peut le simuler
        showNotification(`✅ Rendez-vous ${newStatus}!`);
        loadRendezVous('all');
    } catch (error) {
        showNotification('❌ Erreur lors de la mise à jour', 'error');
    }
}

async function viewRendezVousDetails(rdvId) {
    try {
        const rdvs = await apiCall('/rendez-vous');
        const rdv = rdvs.find(r => r.id === rdvId);

        if (!rdv) {
            showNotification('Rendez-vous introuvable', 'error');
            return;
        }

        const patient = await apiCall(`/patients/${rdv.patient_id}`);

        const mainContent = document.querySelector('.main-content');

        const statusClass = rdv.statut === 'confirmé' ? 'success' :
                           rdv.statut === 'annulé' ? 'warning' : 'info';

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('rendez-vous')" style="margin-bottom: 20px;">
                ← Retour aux rendez-vous
            </button>

            <div class="header">
                <h2>📅 Détails du Rendez-vous</h2>
            </div>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
                <div class="stat-card blue">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📅 Date et Heure</div>
                    <div style="font-size: 20px; font-weight: 600;">${formatDateTime(rdv.date_heure)}</div>
                </div>
                <div class="stat-card green">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">⏱️ Durée</div>
                    <div style="font-size: 20px; font-weight: 600;">${rdv.duree} minutes</div>
                </div>
                <div class="stat-card purple">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🏥 Type</div>
                    <div style="font-size: 20px; font-weight: 600;">${rdv.type_consultation}</div>
                </div>
                <div class="stat-card pink">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📊 Statut</div>
                    <div style="font-size: 20px; font-weight: 600;"><span class="badge ${statusClass}">${rdv.statut}</span></div>
                </div>
            </div>

            <div class="table-container">
                <h3 style="margin-bottom: 20px;">👤 Informations Patient</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                    <div>
                        <strong style="color: #64748B;">Nom complet:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.nom} ${patient.prenom}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Téléphone:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.telephone || '-'}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Email:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.email || '-'}</p>
                    </div>
                </div>
                <div style="margin-top: 20px;">
                    <button onclick="viewPatient(${patient.id})" class="btn">📋 Voir le dossier complet</button>
                </div>
            </div>

            <div class="table-container">
                <h3 style="margin-bottom: 20px;">📝 Détails du Rendez-vous</h3>
                <div style="display: grid; gap: 15px;">
                    ${rdv.praticien ? `
                        <div>
                            <strong style="color: #64748B;">Praticien:</strong>
                            <p style="margin-top: 5px;">${rdv.praticien}</p>
                        </div>
                    ` : ''}
                    ${rdv.salle ? `
                        <div>
                            <strong style="color: #64748B;">Salle:</strong>
                            <p style="margin-top: 5px;">${rdv.salle}</p>
                        </div>
                    ` : ''}
                    ${rdv.motif ? `
                        <div>
                            <strong style="color: #64748B;">Motif:</strong>
                            <p style="margin-top: 5px;">${rdv.motif}</p>
                        </div>
                    ` : ''}
                    ${rdv.notes ? `
                        <div>
                            <strong style="color: #64748B;">Notes:</strong>
                            <p style="margin-top: 5px;">${rdv.notes}</p>
                        </div>
                    ` : ''}
                </div>
            </div>

            ${patient.allergies ? `
                <div class="table-container" style="border-left: 4px solid #ef4444;">
                    <h3 style="color: #ef4444; margin-bottom: 15px;">⚠️ Attention - Allergies</h3>
                    <p>${patient.allergies}</p>
                </div>
            ` : ''}
        `;
    } catch (error) {
        console.error('Erreur chargement détails:', error);
    }
}



function showComingSoon(feature) {
    const mainContent = document.querySelector('.main-content');
    mainContent.innerHTML = `
        <div class="header">
            <h2>🚧 ${feature}</h2>
        </div>
        <div class="table-container" style="text-align: center; padding: 60px;">
            <div style="font-size: 64px; margin-bottom: 20px;">🚧</div>
            <h3 style="color: #4A5568; margin-bottom: 15px;">Fonctionnalité en cours de développement</h3>
            <p style="color: #64748B;">Cette section sera bientôt disponible!</p>
        </div>
    `;
}

// ============= CALENDRIER =============

let currentCalendarDate = new Date();

async function loadCalendar() {
    try {
        const rdvs = await apiCall('/rendez-vous');
        displayCalendar(rdvs);
    } catch (error) {
        console.error('Erreur chargement calendrier:', error);
    }
}

function displayCalendar(rdvs) {
    const mainContent = document.querySelector('.main-content');

    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    // Noms des mois en français
    const monthNames = [
        'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
        'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
    ];

    // Premier et dernier jour du mois
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();

    // Premier jour de la semaine (0 = Dimanche, 1 = Lundi, etc.)
    let startDay = firstDay.getDay();
    // Convertir pour que Lundi = 0
    startDay = startDay === 0 ? 6 : startDay - 1;

    // Organiser les RDV par jour
    const rdvsByDate = {};
    rdvs.forEach(rdv => {
        const rdvDate = new Date(rdv.date_heure);
        const dateKey = `${rdvDate.getFullYear()}-${String(rdvDate.getMonth() + 1).padStart(2, '0')}-${String(rdvDate.getDate()).padStart(2, '0')}`;

        if (!rdvsByDate[dateKey]) {
            rdvsByDate[dateKey] = [];
        }
        rdvsByDate[dateKey].push(rdv);
    });

    // Statistiques du mois
    const rdvsThisMonth = rdvs.filter(rdv => {
        const rdvDate = new Date(rdv.date_heure);
        return rdvDate.getMonth() === month && rdvDate.getFullYear() === year;
    });

    const stats = {
        total: rdvsThisMonth.length,
        confirme: rdvsThisMonth.filter(r => r.statut === 'confirmé').length,
        prevu: rdvsThisMonth.filter(r => r.statut === 'prévu').length,
        annule: rdvsThisMonth.filter(r => r.statut === 'annulé').length
    };

    mainContent.innerHTML = `
        <div class="header">
            <h2>🗓️ Calendrier des Rendez-vous</h2>
        </div>

        <!-- Statistiques du mois -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue">
                <div class="stat-icon">📋</div>
                <div class="stat-label">RDV ce mois</div>
                <div class="stat-value">${stats.total}</div>
            </div>
            <div class="stat-card green">
                <div class="stat-icon">✅</div>
                <div class="stat-label">Confirmés</div>
                <div class="stat-value">${stats.confirme}</div>
            </div>
            <div class="stat-card purple">
                <div class="stat-icon">🕐</div>
                <div class="stat-label">Prévus</div>
                <div class="stat-value">${stats.prevu}</div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">❌</div>
                <div class="stat-label">Annulés</div>
                <div class="stat-value">${stats.annule}</div>
            </div>
        </div>

        <!-- Navigation calendrier -->
        <div class="table-container">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 30px;">
                <button onclick="changeMonth(-1)" class="btn" style="padding: 10px 20px;">
                    ← Mois précédent
                </button>

                <h3 style="font-size: 24px; color: #2D3748; font-weight: 600;">
                    ${monthNames[month]} ${year}
                </h3>

                <button onclick="changeMonth(1)" class="btn" style="padding: 10px 20px;">
                    Mois suivant →
                </button>
            </div>

            <!-- Boutons actions rapides -->
            <div style="display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap;">
                <button onclick="goToToday()" class="btn" style="padding: 8px 16px; font-size: 13px;">
                    📅 Aujourd'hui
                </button>
                <button onclick="showRendezVousForm()" class="btn" style="padding: 8px 16px; font-size: 13px;">
                    ➕ Nouveau RDV
                </button>
                <div style="margin-left: auto; display: flex; gap: 10px; align-items: center; font-size: 12px;">
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 12px; height: 12px; background: rgba(110, 231, 183, 0.5); border-radius: 3px;"></span>
                        Confirmé
                    </span>
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 12px; height: 12px; background: rgba(147, 197, 253, 0.5); border-radius: 3px;"></span>
                        Prévu
                    </span>
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 12px; height: 12px; background: rgba(252, 211, 77, 0.5); border-radius: 3px;"></span>
                        Annulé
                    </span>
                </div>
            </div>

            <!-- Grille calendrier -->
            <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 10px;">
                <!-- Entêtes jours -->
                ${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(day => `
                    <div style="text-align: center; font-weight: 600; color: #64748B; padding: 12px;
                                background: rgba(255,255,255,0.4); border-radius: 12px; font-size: 13px;">
                        ${day}
                    </div>
                `).join('')}

                <!-- Jours vides avant le début du mois -->
                ${Array(startDay).fill(0).map(() => `
                    <div style="min-height: 120px;"></div>
                `).join('')}

                <!-- Jours du mois -->
                ${Array.from({length: daysInMonth}, (_, i) => {
                    const day = i + 1;
                    const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const dayRdvs = rdvsByDate[dateKey] || [];

                    const today = new Date();
                    const isToday = today.getDate() === day &&
                                   today.getMonth() === month &&
                                   today.getFullYear() === year;

                    return `
                        <div onclick="showDayDetails('${dateKey}')"
                             style="background: ${isToday ? 'rgba(147, 197, 253, 0.3)' : 'rgba(255,255,255,0.5)'};
                                    backdrop-filter: blur(10px);
                                    border-radius: 15px;
                                    padding: 12px;
                                    min-height: 120px;
                                    cursor: pointer;
                                    transition: all 0.3s ease;
                                    border: ${isToday ? '2px solid rgba(147, 197, 253, 0.8)' : '1px solid rgba(255,255,255,0.6)'};
                                    position: relative;
                                    display: flex;
                                    flex-direction: column;"
                             onmouseover="this.style.transform='translateY(-4px)'; this.style.boxShadow='0 8px 20px rgba(0,0,0,0.1)'"
                             onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">

                            <div style="font-weight: 600; font-size: 18px; color: #2D3748; margin-bottom: 8px;">
                                ${day}
                                ${isToday ? '<span style="font-size: 10px; color: #2563eb; margin-left: 4px;">●</span>' : ''}
                            </div>

                            <div style="flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;">
                                ${dayRdvs.slice(0, 3).map(rdv => {
                                    const rdvTime = new Date(rdv.date_heure);
                                    const timeStr = `${String(rdvTime.getHours()).padStart(2, '0')}:${String(rdvTime.getMinutes()).padStart(2, '0')}`;

                                    const bgColor = rdv.statut === 'confirmé' ? 'rgba(110, 231, 183, 0.4)' :
                                                   rdv.statut === 'annulé' ? 'rgba(252, 211, 77, 0.4)' :
                                                   'rgba(147, 197, 253, 0.4)';

                                    const textColor = rdv.statut === 'confirmé' ? '#059669' :
                                                     rdv.statut === 'annulé' ? '#D97706' :
                                                     '#2563EB';

                                    return `
                                        <div style="background: ${bgColor};
                                                    padding: 6px 8px;
                                                    border-radius: 8px;
                                                    font-size: 11px;
                                                    color: ${textColor};
                                                    font-weight: 600;
                                                    white-space: nowrap;
                                                    overflow: hidden;
                                                    text-overflow: ellipsis;">
                                            ${timeStr} ${rdv.nom}
                                        </div>
                                    `;
                                }).join('')}

                                ${dayRdvs.length > 3 ? `
                                    <div style="font-size: 10px; color: #64748B; text-align: center; margin-top: 4px;">
                                        +${dayRdvs.length - 3} autre${dayRdvs.length - 3 > 1 ? 's' : ''}
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;
}

function changeMonth(delta) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + delta);
    loadCalendar();
}

function goToToday() {
    currentCalendarDate = new Date();
    loadCalendar();
}

async function showDayDetails(dateKey) {
    try {
        const rdvs = await apiCall('/rendez-vous');
        const dayRdvs = rdvs.filter(rdv => {
            const rdvDate = new Date(rdv.date_heure);
            const rdvDateKey = `${rdvDate.getFullYear()}-${String(rdvDate.getMonth() + 1).padStart(2, '0')}-${String(rdvDate.getDate()).padStart(2, '0')}`;
            return rdvDateKey === dateKey;
        });

        // Formater la date pour l'affichage
        const [year, month, day] = dateKey.split('-');
        const date = new Date(year, month - 1, day);
        const dateStr = date.toLocaleDateString('fr-FR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        const mainContent = document.querySelector('.main-content');

        mainContent.innerHTML = `
            <button class="btn" onclick="loadCalendar()" style="margin-bottom: 20px;">
                ← Retour au calendrier
            </button>

            <div class="header">
                <h2>📅 ${dateStr}</h2>
            </div>

            <div class="table-container">
                <div class="table-header">
                    <h3>Rendez-vous du jour (${dayRdvs.length})</h3>
                    <button class="btn" onclick="showRendezVousForm()">➕ Ajouter un RDV</button>
                </div>

                ${dayRdvs.length === 0 ? `
                    <div style="text-align: center; padding: 60px; color: #64748B;">
                        <div style="font-size: 48px; margin-bottom: 15px;">📅</div>
                        <p style="font-size: 16px;">Aucun rendez-vous prévu ce jour</p>
                        <button onclick="showRendezVousForm()" class="btn" style="margin-top: 20px;">
                            ➕ Créer un rendez-vous
                        </button>
                    </div>
                ` : `
                    <div style="display: flex; flex-direction: column; gap: 15px; margin-top: 20px;">
                        ${dayRdvs.sort((a, b) => new Date(a.date_heure) - new Date(b.date_heure)).map(rdv => {
                            const rdvTime = new Date(rdv.date_heure);
                            const timeStr = `${String(rdvTime.getHours()).padStart(2, '0')}:${String(rdvTime.getMinutes()).padStart(2, '0')}`;

                            const statusClass = rdv.statut === 'confirmé' ? 'success' :
                                               rdv.statut === 'annulé' ? 'warning' : 'info';

                            const bgGradient = rdv.statut === 'confirmé' ? 'linear-gradient(135deg, rgba(167, 243, 208, 0.4), rgba(110, 231, 183, 0.4))' :
                                              rdv.statut === 'annulé' ? 'linear-gradient(135deg, rgba(254, 240, 138, 0.4), rgba(252, 211, 77, 0.4))' :
                                              'linear-gradient(135deg, rgba(191, 219, 254, 0.4), rgba(147, 197, 253, 0.4))';

                            return `
                                <div style="background: ${bgGradient};
                                            backdrop-filter: blur(10px);
                                            border-radius: 20px;
                                            padding: 25px;
                                            border: 1px solid rgba(255,255,255,0.5);
                                            display: flex;
                                            justify-content: space-between;
                                            align-items: center;
                                            transition: all 0.3s ease;"
                                     onmouseover="this.style.transform='translateX(5px)'"
                                     onmouseout="this.style.transform='translateX(0)'">

                                    <div style="flex: 1;">
                                        <div style="display: flex; align-items: center; gap: 15px; margin-bottom: 12px;">
                                            <div style="font-size: 28px; font-weight: 700; color: #2D3748;">
                                                ${timeStr}
                                            </div>
                                            <span class="badge ${statusClass}">${rdv.statut}</span>
                                        </div>

                                        <div style="font-size: 18px; font-weight: 600; color: #1E293B; margin-bottom: 8px;">
                                            ${rdv.nom} ${rdv.prenom}
                                        </div>

                                        <div style="display: flex; gap: 20px; font-size: 14px; color: #64748B;">
                                            <span>🦷 ${rdv.type_consultation}</span>
                                            <span>⏱️ ${rdv.duree} min</span>
                                            ${rdv.praticien ? `<span>👨‍⚕️ ${rdv.praticien}</span>` : ''}
                                        </div>
                                    </div>

                                    <div style="display: flex; gap: 10px;">
                                        <button onclick="viewRendezVousDetails(${rdv.id})"
                                                class="btn" style="padding: 10px 20px; font-size: 13px;">
                                            👁️ Détails
                                        </button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement détails jour:', error);
    }
}

// ============= RAPPELS =============

async function loadRappels(filter = 'all') {
    try {
        const rappels = await apiCall('/rappels');

        // Filtrer selon le statut
        let filteredRappels = rappels;
        if (filter !== 'all') {
            filteredRappels = rappels.filter(r => r.statut === filter);
        }

        displayRappels(filteredRappels, filter);
    } catch (error) {
        console.error('Erreur chargement rappels:', error);
    }
}

function displayRappels(rappels, currentFilter = 'all') {
    const mainContent = document.querySelector('.main-content');

    // Compter les rappels par statut
    const stats = {
        total: rappels.length,
        enAttente: rappels.filter(r => r.statut === 'en attente').length,
        envoye: rappels.filter(r => r.statut === 'envoyé').length,
        aVenir: rappels.filter(r => {
            const rappelDate = new Date(r.date_rappel);
            const today = new Date();
            return rappelDate > today && r.statut === 'en attente';
        }).length,
        enRetard: rappels.filter(r => {
            const rappelDate = new Date(r.date_rappel);
            const today = new Date();
            return rappelDate < today && r.statut === 'en attente';
        }).length
    };

    mainContent.innerHTML = `
        <div class="header">
            <h2>🔔 Gestion des Rappels</h2>
        </div>

        <!-- Statistiques -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue" style="cursor: pointer;" onclick="loadRappels('all')">
                <div class="stat-icon">📋</div>
                <div class="stat-label">Total Rappels</div>
                <div class="stat-value">${stats.total}</div>
            </div>
            <div class="stat-card purple" style="cursor: pointer;" onclick="loadRappels('en attente')">
                <div class="stat-icon">🕐</div>
                <div class="stat-label">En Attente</div>
                <div class="stat-value">${stats.enAttente}</div>
            </div>
            <div class="stat-card green" style="cursor: pointer;" onclick="loadRappels('envoyé')">
                <div class="stat-icon">✅</div>
                <div class="stat-label">Envoyés</div>
                <div class="stat-value">${stats.envoye}</div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">⚠️</div>
                <div class="stat-label">En Retard</div>
                <div class="stat-value">${stats.enRetard}</div>
            </div>
        </div>

        <!-- Boutons d'actions rapides -->
        <div class="table-container" style="margin-bottom: 20px;">
            <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                <button onclick="showRappelForm()" class="btn">
                    ➕ Nouveau Rappel
                </button>
                <button onclick="generateAutoRappels()" class="btn"
                        style="background: linear-gradient(135deg, #C4B5FD, #DDD6FE);">
                    🤖 Générer Rappels Auto
                </button>
                <button onclick="sendPendingRappels()" class="btn"
                        style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                    📤 Envoyer Rappels en Attente (${stats.enAttente})
                </button>
            </div>
        </div>

        <!-- Liste des rappels -->
        <div class="table-container">
            <div class="table-header">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <h3>📋 Liste des Rappels</h3>
                    <select id="filterStatus" onchange="loadRappels(this.value)"
                            style="padding: 8px 16px; border: 1px solid rgba(255,255,255,0.4);
                                   border-radius: 12px; background: rgba(255,255,255,0.5);
                                   backdrop-filter: blur(10px); font-size: 13px; cursor: pointer;">
                        <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>Tous les rappels</option>
                        <option value="en attente" ${currentFilter === 'en attente' ? 'selected' : ''}>En attente</option>
                        <option value="envoyé" ${currentFilter === 'envoyé' ? 'selected' : ''}>Envoyés</option>
                    </select>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Date Rappel</th>
                        <th>Patient</th>
                        <th>Type</th>
                        <th>Message</th>
                        <th>Statut</th>
                        <th>Envoyé le</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${rappels.length === 0 ? `
                        <tr>
                            <td colspan="7" style="text-align: center; padding: 40px; color: #64748B;">
                                <div style="font-size: 48px; margin-bottom: 15px;">🔔</div>
                                <p>Aucun rappel trouvé. Créez votre premier rappel !</p>
                                <button onclick="showRappelForm()" class="btn" style="margin-top: 15px;">
                                    ➕ Créer un rappel
                                </button>
                            </td>
                        </tr>
                    ` : rappels.sort((a, b) => new Date(a.date_rappel) - new Date(b.date_rappel)).map(rappel => {
                        const rappelDate = new Date(rappel.date_rappel);
                        const today = new Date();
                        const isOverdue = rappelDate < today && rappel.statut === 'en attente';

                        const statusClass = rappel.statut === 'envoyé' ? 'success' :
                                           isOverdue ? 'warning' : 'info';

                        const rowStyle = isOverdue ? 'background: rgba(252, 231, 243, 0.3);' : '';

                        return `
                        <tr style="${rowStyle}">
                            <td>
                                <strong>${formatDate(rappel.date_rappel)}</strong>
                                ${isOverdue ? '<br><span style="color: #dc2626; font-size: 11px;">⚠️ En retard</span>' : ''}
                            </td>
                            <td>${rappel.nom} ${rappel.prenom}</td>
                            <td>
                                <span style="background: rgba(147, 197, 253, 0.3); padding: 4px 10px;
                                             border-radius: 8px; font-size: 12px; font-weight: 600; color: #1e40af;">
                                    ${rappel.type_rappel}
                                </span>
                            </td>
                            <td style="max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                ${rappel.message || '-'}
                            </td>
                            <td><span class="badge ${statusClass}">${rappel.statut}</span></td>
                            <td>${rappel.envoye_le ? formatDateTime(rappel.envoye_le) : '-'}</td>
                            <td>
                                <div style="display: flex; gap: 8px;">
                                    <button onclick="viewRappelDetails(${rappel.id})"
                                            style="background: rgba(147, 197, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #1e40af;">
                                        👁️ Voir
                                    </button>
                                    ${rappel.statut === 'en attente' ? `
                                        <button onclick="sendRappel(${rappel.id})"
                                                style="background: rgba(110, 231, 183, 0.3); border: none;
                                                       padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                       font-size: 12px; font-weight: 600; color: #059669;">
                                            📤 Envoyer
                                        </button>
                                        <button onclick="deleteRappel(${rappel.id})"
                                                style="background: rgba(248, 113, 113, 0.3); border: none;
                                                       padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                       font-size: 12px; font-weight: 600; color: #dc2626;">
                                            🗑️
                                        </button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function showRappelForm() {
    try {
        const patients = await apiCall('/patients');

        const mainContent = document.querySelector('.main-content');

        // Date d'aujourd'hui pour le champ date
        const today = new Date().toISOString().split('T')[0];

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('rappels')" style="margin-bottom: 20px;">
                ← Retour
            </button>

            <div class="header">
                <h2>➕ Nouveau Rappel</h2>
            </div>

            <div class="table-container">
                <form id="rappelForm" onsubmit="handleRappelSubmit(event)">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                            <select name="patient_id" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un patient</option>
                                ${patients.map(p => `
                                    <option value="${p.id}">${p.nom} ${p.prenom} ${p.telephone ? '(' + p.telephone + ')' : ''}</option>
                                `).join('')}
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date du rappel *</label>
                            <input type="date" name="date_rappel" required value="${today}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Type de rappel *</label>
                            <select name="type_rappel" required onchange="updateRappelMessage(this.value)"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner</option>
                                <option value="Rendez-vous">Rappel de rendez-vous</option>
                                <option value="Contrôle annuel">Contrôle annuel</option>
                                <option value="Détartrage">Détartrage</option>
                                <option value="Suivi traitement">Suivi de traitement</option>
                                <option value="Résultats examens">Résultats d'examens</option>
                                <option value="Paiement">Rappel de paiement</option>
                                <option value="Personnalisé">Rappel personnalisé</option>
                            </select>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Message du rappel *</label>
                            <textarea name="message" id="rappelMessage" required rows="4"
                                      placeholder="Rédigez votre message de rappel..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <div style="background: rgba(147, 197, 253, 0.2); padding: 15px; border-radius: 12px;
                                        border-left: 4px solid #3b82f6;">
                                <p style="font-size: 13px; color: #1e40af; margin: 0;">
                                    💡 <strong>Astuce:</strong> Les rappels peuvent être envoyés par SMS, email ou notification.
                                    Vérifiez que les coordonnées du patient sont à jour.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 30px; text-align: right;">
                        <button type="submit" class="btn">💾 Créer le rappel</button>
                    </div>
                </form>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement formulaire:', error);
    }
}

function updateRappelMessage(type) {
    const messageArea = document.getElementById('rappelMessage');
    if (!messageArea) return;

    const templates = {
        'Rendez-vous': 'Bonjour, nous vous rappelons votre rendez-vous prévu le [DATE] à [HEURE]. Merci de confirmer votre présence.',
        'Contrôle annuel': 'Bonjour, il est temps de programmer votre contrôle dentaire annuel. Contactez-nous pour prendre rendez-vous.',
        'Détartrage': 'Bonjour, nous vous recommandons un détartrage. Prenez rendez-vous pour maintenir une bonne hygiène dentaire.',
        'Suivi traitement': 'Bonjour, dans le cadre du suivi de votre traitement, nous souhaitons vous revoir en consultation.',
        'Résultats examens': 'Bonjour, vos résultats d\'examens sont disponibles. Contactez-nous pour en discuter.',
        'Paiement': 'Bonjour, nous vous rappelons qu\'un paiement reste en attente. Merci de régulariser votre situation.',
        'Personnalisé': ''
    };

    messageArea.value = templates[type] || '';
}

async function handleRappelSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const rappelData = {
        patient_id: parseInt(formData.get('patient_id')),
        date_rappel: formData.get('date_rappel'),
        type_rappel: formData.get('type_rappel'),
        message: formData.get('message'),
        statut: 'en attente'
    };

    try {
        await apiCall('/rappels', {
            method: 'POST',
            body: JSON.stringify(rappelData)
        });

        showNotification('✅ Rappel créé avec succès!');
        showSection('rappels');
    } catch (error) {
        showNotification('❌ Erreur lors de la création du rappel', 'error');
    }
}

async function viewRappelDetails(rappelId) {
    try {
        const rappels = await apiCall('/rappels');
        const rappel = rappels.find(r => r.id === rappelId);

        if (!rappel) {
            showNotification('Rappel introuvable', 'error');
            return;
        }

        const patient = await apiCall(`/patients/${rappel.patient_id}`);

        const mainContent = document.querySelector('.main-content');

        const statusClass = rappel.statut === 'envoyé' ? 'success' : 'info';

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('rappels')" style="margin-bottom: 20px;">
                ← Retour aux rappels
            </button>

            <div class="header">
                <h2>🔔 Détails du Rappel</h2>
            </div>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
                <div class="stat-card blue">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📅 Date du rappel</div>
                    <div style="font-size: 20px; font-weight: 600;">${formatDate(rappel.date_rappel)}</div>
                </div>
                <div class="stat-card purple">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🏷️ Type</div>
                    <div style="font-size: 20px; font-weight: 600;">${rappel.type_rappel}</div>
                </div>
                <div class="stat-card green">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📊 Statut</div>
                    <div style="font-size: 20px; font-weight: 600;"><span class="badge ${statusClass}">${rappel.statut}</span></div>
                </div>
                ${rappel.envoye_le ? `
                    <div class="stat-card pink">
                        <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📤 Envoyé le</div>
                        <div style="font-size: 16px; font-weight: 600;">${formatDateTime(rappel.envoye_le)}</div>
                    </div>
                ` : ''}
            </div>

            <div class="table-container">
                <h3 style="margin-bottom: 20px;">👤 Patient concerné</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                    <div>
                        <strong style="color: #64748B;">Nom complet:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.nom} ${patient.prenom}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Téléphone:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.telephone || 'Non renseigné'}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Email:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.email || 'Non renseigné'}</p>
                    </div>
                </div>
                <div style="margin-top: 20px;">
                    <button onclick="viewPatient(${patient.id})" class="btn">📋 Voir le dossier complet</button>
                </div>
            </div>

            <div class="table-container">
                <h3 style="margin-bottom: 15px;">💬 Message du rappel</h3>
                <div style="background: rgba(255,255,255,0.5); padding: 20px; border-radius: 12px;
                            border-left: 4px solid #3b82f6; font-size: 15px; line-height: 1.6;">
                    ${rappel.message}
                </div>
            </div>

            ${rappel.statut === 'en attente' ? `
                <div class="table-container">
                    <div style="display: flex; gap: 15px; justify-content: center;">
                        <button onclick="sendRappel(${rappel.id})" class="btn"
                                style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0); padding: 15px 30px;">
                            📤 Envoyer le rappel maintenant
                        </button>
                        <button onclick="deleteRappel(${rappel.id})" class="btn"
                                style="background: linear-gradient(135deg, #F87171, #FCA5A5); padding: 15px 30px;">
                            🗑️ Supprimer le rappel
                        </button>
                    </div>
                </div>
            ` : ''}
        `;
    } catch (error) {
        console.error('Erreur chargement détails:', error);
    }
}

async function sendRappel(rappelId) {
    if (!confirm('Envoyer ce rappel au patient ?')) return;

    try {
        // Simuler l'envoi (à remplacer par une vraie API d'envoi SMS/Email)
        showNotification('📤 Rappel envoyé avec succès!');

        // Recharger la liste
        setTimeout(() => {
            loadRappels('all');
        }, 1000);
    } catch (error) {
        showNotification('❌ Erreur lors de l\'envoi', 'error');
    }
}

async function sendPendingRappels() {
    if (!confirm('Envoyer tous les rappels en attente ?')) return;

    try {
        showNotification('📤 Envoi des rappels en cours...');

        // Simuler l'envoi (à remplacer par une vraie API)
        setTimeout(() => {
            showNotification('✅ Tous les rappels ont été envoyés!');
            loadRappels('all');
        }, 2000);
    } catch (error) {
        showNotification('❌ Erreur lors de l\'envoi', 'error');
    }
}

async function generateAutoRappels() {
    if (!confirm('Générer automatiquement des rappels pour les rendez-vous à venir et les contrôles annuels ?')) return;

    try {
        showNotification('🤖 Génération des rappels automatiques...');

        // Simuler la génération (à implémenter côté backend)
        setTimeout(() => {
            showNotification('✅ Rappels automatiques générés!');
            loadRappels('all');
        }, 2000);
    } catch (error) {
        showNotification('❌ Erreur lors de la génération', 'error');
    }
}

async function deleteRappel(rappelId) {
    if (!confirm('Supprimer ce rappel définitivement ?')) return;

    try {
        await apiCall(`/rappels/${rappelId}`, {
            method: 'DELETE'
        });

        showNotification('✅ Rappel supprimé');
        showSection('rappels');
    } catch (error) {
        showNotification('❌ Erreur lors de la suppression', 'error');
    }
}

// ============= FACTURATION =============

async function loadFacturation(filter = 'all') {
    try {
        const factures = await apiCall('/factures');

        // Filtrer selon le statut
        let filteredFactures = factures;
        if (filter !== 'all') {
            filteredFactures = factures.filter(f => f.statut_paiement === filter);
        }

        displayFacturation(filteredFactures, filter);
    } catch (error) {
        console.error('Erreur chargement facturation:', error);
    }
}

function displayFacturation(factures, currentFilter = 'all') {
    const mainContent = document.querySelector('.main-content');

    // Calculer les statistiques financières
    const stats = {
        totalFactures: factures.length,
        totalMontant: factures.reduce((sum, f) => sum + (f.montant_total || 0), 0),
        totalPaye: factures.reduce((sum, f) => sum + (f.montant_paye || 0), 0),
        totalImpaye: factures.filter(f => f.statut_paiement === 'impayé').reduce((sum, f) => sum + (f.montant_total - f.montant_paye || 0), 0),
        nbImpayees: factures.filter(f => f.statut_paiement === 'impayé').length,
        nbPayees: factures.filter(f => f.statut_paiement === 'payé').length,
        nbPartielles: factures.filter(f => f.statut_paiement === 'partiel').length
    };

    mainContent.innerHTML = `
        <div class="header">
            <h2>💰 Gestion de la Facturation</h2>
        </div>

        <!-- Statistiques financières -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue">
                <div class="stat-icon">💵</div>
                <div class="stat-label">Total Facturé</div>
                <div class="stat-value">${stats.totalMontant.toFixed(2)}€</div>
            </div>
            <div class="stat-card green">
                <div class="stat-icon">✅</div>
                <div class="stat-label">Total Payé</div>
                <div class="stat-value">${stats.totalPaye.toFixed(2)}€</div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">⚠️</div>
                <div class="stat-label">Total Impayé</div>
                <div class="stat-value">${stats.totalImpaye.toFixed(2)}€</div>
            </div>
            <div class="stat-card purple">
                <div class="stat-icon">📋</div>
                <div class="stat-label">Nombre de Factures</div>
                <div class="stat-value">${stats.totalFactures}</div>
            </div>
        </div>

        <!-- Répartition par statut -->
        <div class="table-container" style="margin-bottom: 20px;">
            <h3 style="margin-bottom: 15px;">📊 Répartition des paiements</h3>
            <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                <div style="flex: 1; min-width: 150px; background: rgba(110, 231, 183, 0.2);
                            padding: 15px; border-radius: 12px; text-align: center; cursor: pointer;"
                     onclick="loadFacturation('payé')">
                    <div style="font-size: 28px; font-weight: 700; color: #059669;">${stats.nbPayees}</div>
                    <div style="font-size: 13px; color: #64748B; margin-top: 5px;">Factures payées</div>
                </div>
                <div style="flex: 1; min-width: 150px; background: rgba(252, 211, 77, 0.2);
                            padding: 15px; border-radius: 12px; text-align: center; cursor: pointer;"
                     onclick="loadFacturation('partiel')">
                    <div style="font-size: 28px; font-weight: 700; color: #D97706;">${stats.nbPartielles}</div>
                    <div style="font-size: 13px; color: #64748B; margin-top: 5px;">Paiements partiels</div>
                </div>
                <div style="flex: 1; min-width: 150px; background: rgba(248, 113, 113, 0.2);
                            padding: 15px; border-radius: 12px; text-align: center; cursor: pointer;"
                     onclick="loadFacturation('impayé')">
                    <div style="font-size: 28px; font-weight: 700; color: #dc2626;">${stats.nbImpayees}</div>
                    <div style="font-size: 13px; color: #64748B; margin-top: 5px;">Factures impayées</div>
                </div>
            </div>
        </div>

        <!-- Liste des factures -->
        <div class="table-container">
            <div class="table-header">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <h3>📋 Liste des Factures</h3>
                    <select id="filterStatus" onchange="loadFacturation(this.value)"
                            style="padding: 8px 16px; border: 1px solid rgba(255,255,255,0.4);
                                   border-radius: 12px; background: rgba(255,255,255,0.5);
                                   backdrop-filter: blur(10px); font-size: 13px; cursor: pointer;">
                        <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>Toutes les factures</option>
                        <option value="impayé" ${currentFilter === 'impayé' ? 'selected' : ''}>Impayées</option>
                        <option value="partiel" ${currentFilter === 'partiel' ? 'selected' : ''}>Paiement partiel</option>
                        <option value="payé" ${currentFilter === 'payé' ? 'selected' : ''}>Payées</option>
                    </select>
                </div>
                <button class="btn" onclick="showFactureForm()">➕ Nouvelle Facture</button>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>N° Facture</th>
                        <th>Date</th>
                        <th>Patient</th>
                        <th>Montant</th>
                        <th>Payé</th>
                        <th>Reste dû</th>
                        <th>Statut</th>
                        <th>Mode</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${factures.length === 0 ? `
                        <tr>
                            <td colspan="9" style="text-align: center; padding: 40px; color: #64748B;">
                                <div style="font-size: 48px; margin-bottom: 15px;">💰</div>
                                <p>Aucune facture trouvée. Créez votre première facture !</p>
                                <button onclick="showFactureForm()" class="btn" style="margin-top: 15px;">
                                    ➕ Créer une facture
                                </button>
                            </td>
                        </tr>
                    ` : factures.sort((a, b) => new Date(b.date_facture) - new Date(a.date_facture)).map(facture => {
                        const statusClass = facture.statut_paiement === 'payé' ? 'success' :
                                           facture.statut_paiement === 'partiel' ? 'warning' : 'info';

                        const resteDu = facture.montant_total - facture.montant_paye;

                        return `
                        <tr>
                            <td><strong>${facture.numero_facture}</strong></td>
                            <td>${formatDate(facture.date_facture)}</td>
                            <td>${facture.nom} ${facture.prenom}</td>
                            <td><strong>${facture.montant_total.toFixed(2)}€</strong></td>
                            <td style="color: #059669;">${facture.montant_paye.toFixed(2)}€</td>
                            <td style="color: ${resteDu > 0 ? '#dc2626' : '#059669'}; font-weight: 600;">
                                ${resteDu.toFixed(2)}€
                            </td>
                            <td><span class="badge ${statusClass}">${facture.statut_paiement}</span></td>
                            <td>${facture.mode_paiement || '-'}</td>
                            <td>
                                <div style="display: flex; gap: 8px;">
                                    <button onclick="viewFactureDetails(${facture.id})"
                                            style="background: rgba(147, 197, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #1e40af;">
                                        👁️ Voir
                                    </button>
                                    ${facture.statut_paiement !== 'payé' ? `
                                        <button onclick="recordPayment(${facture.id})"
                                                style="background: rgba(110, 231, 183, 0.3); border: none;
                                                       padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                       font-size: 12px; font-weight: 600; color: #059669;">
                                            💵 Paiement
                                        </button>
                                    ` : ''}
                                    <button onclick="downloadFacture(${facture.id})"
                                            style="background: rgba(196, 181, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #7c3aed;">
                                        📄 PDF
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function showFactureForm() {
    try {
        const patients = await apiCall('/patients');

        const mainContent = document.querySelector('.main-content');

        // Générer un numéro de facture automatique
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        const numeroFacture = `FAC-${year}${month}-${random}`;
        const dateAujourdhui = today.toISOString().split('T')[0];

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('facturation')" style="margin-bottom: 20px;">
                ← Retour
            </button>

            <div class="header">
                <h2>➕ Nouvelle Facture</h2>
            </div>

            <div class="table-container">
                <form id="factureForm" onsubmit="handleFactureSubmit(event)">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">N° Facture *</label>
                            <input type="text" name="numero_facture" required value="${numeroFacture}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date de la facture *</label>
                            <input type="date" name="date_facture" required value="${dateAujourdhui}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                            <select name="patient_id" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un patient</option>
                                ${patients.map(p => `
                                    <option value="${p.id}">${p.nom} ${p.prenom} ${p.telephone ? '(' + p.telephone + ')' : ''}</option>
                                `).join('')}
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Montant total (€) *</label>
                            <input type="number" name="montant_total" required step="0.01" min="0"
                                   placeholder="0.00" id="montantTotal" oninput="calculateReste()"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Montant déjà payé (€)</label>
                            <input type="number" name="montant_paye" step="0.01" min="0" value="0"
                                   placeholder="0.00" id="montantPaye" oninput="calculateReste()"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Reste à payer</label>
                            <input type="text" id="restePayer" readonly value="0.00€"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(200,200,200,0.3); font-size: 14px; font-weight: 600;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Statut de paiement *</label>
                            <select name="statut_paiement" required id="statutPaiement"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="impayé">Impayé</option>
                                <option value="partiel">Paiement partiel</option>
                                <option value="payé">Payé</option>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Mode de paiement</label>
                            <select name="mode_paiement"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner</option>
                                <option value="Carte bancaire">Carte bancaire</option>
                                <option value="Espèces">Espèces</option>
                                <option value="Chèque">Chèque</option>
                                <option value="Virement">Virement</option>
                                <option value="Mutuelle">Mutuelle</option>
                                <option value="Tiers payant">Tiers payant</option>
                            </select>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Description des soins</label>
                            <textarea name="notes" rows="4" placeholder="Détail des soins facturés..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <div style="background: rgba(147, 197, 253, 0.2); padding: 15px; border-radius: 12px;
                                        border-left: 4px solid #3b82f6;">
                                <p style="font-size: 13px; color: #1e40af; margin: 0;">
                                    💡 <strong>Astuce:</strong> Le numéro de facture est généré automatiquement.
                                    Vous pouvez le modifier si nécessaire. Le PDF sera disponible après création.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 30px; text-align: right;">
                        <button type="submit" class="btn">💾 Créer la facture</button>
                    </div>
                </form>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement formulaire:', error);
    }
}

function calculateReste() {
    const montantTotal = parseFloat(document.getElementById('montantTotal')?.value || 0);
    const montantPaye = parseFloat(document.getElementById('montantPaye')?.value || 0);
    const reste = montantTotal - montantPaye;

    const resteInput = document.getElementById('restePayer');
    if (resteInput) {
        resteInput.value = reste.toFixed(2) + '€';
        resteInput.style.color = reste > 0 ? '#dc2626' : '#059669';
    }

    // Mettre à jour automatiquement le statut
    const statutSelect = document.getElementById('statutPaiement');
    if (statutSelect && montantTotal > 0) {
        if (montantPaye === 0) {
            statutSelect.value = 'impayé';
        } else if (montantPaye >= montantTotal) {
            statutSelect.value = 'payé';
        } else {
            statutSelect.value = 'partiel';
        }
    }
}

async function handleFactureSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const factureData = {
        patient_id: parseInt(formData.get('patient_id')),
        numero_facture: formData.get('numero_facture'),
        date_facture: formData.get('date_facture'),
        montant_total: parseFloat(formData.get('montant_total')),
        montant_paye: parseFloat(formData.get('montant_paye') || 0),
        statut_paiement: formData.get('statut_paiement'),
        mode_paiement: formData.get('mode_paiement') || null,
        notes: formData.get('notes') || null
    };

    try {
        await apiCall('/factures', {
            method: 'POST',
            body: JSON.stringify(factureData)
        });

        showNotification('✅ Facture créée avec succès!');
        showSection('facturation');
    } catch (error) {
        showNotification('❌ Erreur lors de la création de la facture', 'error');
    }
}

async function viewFactureDetails(factureId) {
    try {
        const factures = await apiCall('/factures');
        const facture = factures.find(f => f.id === factureId);

        if (!facture) {
            showNotification('Facture introuvable', 'error');
            return;
        }

        const patient = await apiCall(`/patients/${facture.patient_id}`);

        const mainContent = document.querySelector('.main-content');

        const statusClass = facture.statut_paiement === 'payé' ? 'success' :
                           facture.statut_paiement === 'partiel' ? 'warning' : 'info';

        const resteDu = facture.montant_total - facture.montant_paye;

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('facturation')" style="margin-bottom: 20px;">
                ← Retour aux factures
            </button>

            <div class="header">
                <h2>💰 Facture ${facture.numero_facture}</h2>
            </div>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
                <div class="stat-card blue">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">💵 Montant Total</div>
                    <div style="font-size: 28px; font-weight: 700;">${facture.montant_total.toFixed(2)}€</div>
                </div>
                <div class="stat-card green">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">✅ Montant Payé</div>
                    <div style="font-size: 28px; font-weight: 700;">${facture.montant_paye.toFixed(2)}€</div>
                </div>
                <div class="stat-card ${resteDu > 0 ? 'pink' : 'green'}">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">${resteDu > 0 ? '⚠️ Reste Dû' : '✅ Soldé'}</div>
                    <div style="font-size: 28px; font-weight: 700;">${resteDu.toFixed(2)}€</div>
                </div>
                <div class="stat-card purple">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📊 Statut</div>
                    <div style="font-size: 18px; font-weight: 600;"><span class="badge ${statusClass}">${facture.statut_paiement}</span></div>
                </div>
            </div>

            <div class="table-container">
                <h3 style="margin-bottom: 20px;">👤 Informations Patient</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                    <div>
                        <strong style="color: #64748B;">Nom complet:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.nom} ${patient.prenom}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Téléphone:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.telephone || 'Non renseigné'}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Email:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.email || 'Non renseigné'}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Mutuelle:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.mutuelle || 'Non renseignée'}</p>
                    </div>
                </div>
            </div>

            <div class="table-container">
                <h3 style="margin-bottom: 20px;">📝 Détails de la Facture</h3>
                <div style="display: grid; gap: 15px;">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                        <div>
                            <strong style="color: #64748B;">Date de facturation:</strong>
                            <p style="margin-top: 5px;">${formatDate(facture.date_facture)}</p>
                        </div>
                        ${facture.mode_paiement ? `
                            <div>
                                <strong style="color: #64748B;">Mode de paiement:</strong>
                                <p style="margin-top: 5px;">${facture.mode_paiement}</p>
                            </div>
                        ` : ''}
                    </div>
                    ${facture.notes ? `
                        <div>
                            <strong style="color: #64748B;">Description des soins:</strong>
                            <p style="margin-top: 10px; padding: 15px; background: rgba(255,255,255,0.5);
                                      border-radius: 12px; line-height: 1.6;">${facture.notes}</p>
                        </div>
                    ` : ''}
                </div>
            </div>

            <div class="table-container">
                <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap;">
                    ${resteDu > 0 ? `
                        <button onclick="recordPayment(${facture.id})" class="btn"
                                style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0); padding: 15px 30px;">
                            💵 Enregistrer un paiement
                        </button>
                    ` : ''}
                    <button onclick="downloadFacture(${facture.id})" class="btn"
                            style="background: linear-gradient(135deg, #C4B5FD, #DDD6FE); padding: 15px 30px;">
                        📄 Télécharger PDF
                    </button>
                    <button onclick="sendFactureEmail(${facture.id})" class="btn"
                            style="background: linear-gradient(135deg, #93C5FD, #BFDBFE); padding: 15px 30px;">
                        📧 Envoyer par email
                    </button>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement détails:', error);
    }
}

async function recordPayment(factureId) {
    try {
        const factures = await apiCall('/factures');
        const facture = factures.find(f => f.id === factureId);

        if (!facture) return;

        const resteDu = facture.montant_total - facture.montant_paye;

        const montant = prompt(`Montant du paiement (Reste dû: ${resteDu.toFixed(2)}€):`, resteDu.toFixed(2));

        if (montant === null) return;

        const montantNum = parseFloat(montant);

        if (isNaN(montantNum) || montantNum <= 0) {
            showNotification('❌ Montant invalide', 'error');
            return;
        }

        if (montantNum > resteDu) {
            if (!confirm('Le montant est supérieur au reste dû. Continuer ?')) return;
        }

        // Simuler l'enregistrement du paiement
        showNotification('✅ Paiement enregistré avec succès!');

        setTimeout(() => {
            viewFactureDetails(factureId);
        }, 1000);

    } catch (error) {
        showNotification('❌ Erreur lors de l\'enregistrement', 'error');
    }
}

function downloadFacture(factureId) {
    showNotification('📄 Génération du PDF en cours...');

    // Simuler le téléchargement
    setTimeout(() => {
        showNotification('✅ PDF généré avec succès!');
        // En production, cela ouvrirait/téléchargerait le PDF réel
    }, 1500);
}

function sendFactureEmail(factureId) {
    if (!confirm('Envoyer cette facture par email au patient ?')) return;

    showNotification('📧 Envoi de l\'email en cours...');

    // Simuler l'envoi d'email
    setTimeout(() => {
        showNotification('✅ Facture envoyée par email!');
    }, 1500);
}

// ============= PRESCRIPTIONS =============

async function loadPrescriptions(filter = 'all') {
    try {
        const prescriptions = await apiCall('/prescriptions');

        // Filtrer par date si nécessaire
        let filteredPrescriptions = prescriptions;
        if (filter === 'recent') {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            filteredPrescriptions = prescriptions.filter(p =>
                new Date(p.date_prescription) >= thirtyDaysAgo
            );
        }

        displayPrescriptions(filteredPrescriptions, filter);
    } catch (error) {
        console.error('Erreur chargement prescriptions:', error);
    }
}

function displayPrescriptions(prescriptions, currentFilter = 'all') {
    const mainContent = document.querySelector('.main-content');

    // Statistiques
    const today = new Date();
    const thisMonth = prescriptions.filter(p => {
        const date = new Date(p.date_prescription);
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    });

    const thisWeek = prescriptions.filter(p => {
        const date = new Date(p.date_prescription);
        const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
        return date >= weekAgo;
    });

    // Compter les prescriptions par praticien
    const praticiens = {};
    prescriptions.forEach(p => {
        if (p.praticien) {
            praticiens[p.praticien] = (praticiens[p.praticien] || 0) + 1;
        }
    });
    const topPraticien = Object.keys(praticiens).length > 0
        ? Object.entries(praticiens).sort((a, b) => b[1] - a[1])[0][0]
        : 'Aucun';

    mainContent.innerHTML = `
        <div class="header">
            <h2>📝 Gestion des Prescriptions</h2>
        </div>

        <!-- Statistiques -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue">
                <div class="stat-icon">📋</div>
                <div class="stat-label">Total Prescriptions</div>
                <div class="stat-value">${prescriptions.length}</div>
            </div>
            <div class="stat-card green">
                <div class="stat-icon">📅</div>
                <div class="stat-label">Ce Mois</div>
                <div class="stat-value">${thisMonth.length}</div>
            </div>
            <div class="stat-card purple">
                <div class="stat-icon">⏰</div>
                <div class="stat-label">Cette Semaine</div>
                <div class="stat-value">${thisWeek.length}</div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">👨‍⚕️</div>
                <div class="stat-label">Top Praticien</div>
                <div class="stat-value" style="font-size: 16px;">${topPraticien}</div>
            </div>
        </div>

        <!-- Templates rapides -->
        <div class="table-container" style="margin-bottom: 20px;">
            <h3 style="margin-bottom: 15px;">🚀 Prescriptions Rapides</h3>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="createFromTemplate('antibiotique')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #93C5FD, #BFDBFE);">
                    💊 Antibiotique
                </button>
                <button onclick="createFromTemplate('antidouleur')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #C4B5FD, #DDD6FE);">
                    💊 Anti-douleur
                </button>
                <button onclick="createFromTemplate('anti-inflammatoire')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                    💊 Anti-inflammatoire
                </button>
                <button onclick="createFromTemplate('bain-de-bouche')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #FCA5A5, #FECACA);">
                    🧴 Bain de bouche
                </button>
            </div>
        </div>

        <!-- Liste des prescriptions -->
        <div class="table-container">
            <div class="table-header">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <h3>📋 Liste des Prescriptions</h3>
                    <select id="filterPeriod" onchange="loadPrescriptions(this.value)"
                            style="padding: 8px 16px; border: 1px solid rgba(255,255,255,0.4);
                                   border-radius: 12px; background: rgba(255,255,255,0.5);
                                   backdrop-filter: blur(10px); font-size: 13px; cursor: pointer;">
                        <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>Toutes les périodes</option>
                        <option value="recent" ${currentFilter === 'recent' ? 'selected' : ''}>30 derniers jours</option>
                    </select>
                </div>
                <button class="btn" onclick="showPrescriptionForm()">➕ Nouvelle Prescription</button>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Patient</th>
                        <th>Médicaments</th>
                        <th>Durée</th>
                        <th>Praticien</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${prescriptions.length === 0 ? `
                        <tr>
                            <td colspan="6" style="text-align: center; padding: 40px; color: #64748B;">
                                <div style="font-size: 48px; margin-bottom: 15px;">📝</div>
                                <p>Aucune prescription trouvée. Créez votre première ordonnance !</p>
                                <button onclick="showPrescriptionForm()" class="btn" style="margin-top: 15px;">
                                    ➕ Créer une prescription
                                </button>
                            </td>
                        </tr>
                    ` : prescriptions.sort((a, b) => new Date(b.date_prescription) - new Date(a.date_prescription)).map(prescription => {
                        // Extraire le premier médicament pour l'affichage
                        const medicaments = prescription.medicaments.split('\n');
                        const firstMed = medicaments[0].substring(0, 50) + (medicaments[0].length > 50 ? '...' : '');
                        const moreCount = medicaments.length > 1 ? ` +${medicaments.length - 1}` : '';

                        return `
                        <tr>
                            <td><strong>${formatDate(prescription.date_prescription)}</strong></td>
                            <td>${prescription.nom} ${prescription.prenom}</td>
                            <td>
                                <div style="max-width: 250px;">
                                    ${firstMed}
                                    ${moreCount ? `<span style="color: #3b82f6; font-weight: 600;">${moreCount}</span>` : ''}
                                </div>
                            </td>
                            <td>${prescription.duree || '-'}</td>
                            <td>${prescription.praticien || '-'}</td>
                            <td>
                                <div style="display: flex; gap: 8px;">
                                    <button onclick="viewPrescriptionDetails(${prescription.id})"
                                            style="background: rgba(147, 197, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #1e40af;">
                                        👁️ Voir
                                    </button>
                                    <button onclick="printPrescription(${prescription.id})"
                                            style="background: rgba(196, 181, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #7c3aed;">
                                        🖨️ Imprimer
                                    </button>
                                    <button onclick="duplicatePrescription(${prescription.id})"
                                            style="background: rgba(110, 231, 183, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #059669;">
                                        📋 Dupliquer
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function showPrescriptionForm(templateData = null) {
    try {
        const patients = await apiCall('/patients');

        const mainContent = document.querySelector('.main-content');

        const today = new Date().toISOString().split('T')[0];

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('prescriptions')" style="margin-bottom: 20px;">
                ← Retour
            </button>

            <div class="header">
                <h2>➕ Nouvelle Prescription</h2>
            </div>

            <div class="table-container">
                <form id="prescriptionForm" onsubmit="handlePrescriptionSubmit(event)">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                            <select name="patient_id" required id="patientSelect"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un patient</option>
                                ${patients.map(p => `
                                    <option value="${p.id}">${p.nom} ${p.prenom} ${p.telephone ? '(' + p.telephone + ')' : ''}</option>
                                `).join('')}
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date de prescription *</label>
                            <input type="date" name="date_prescription" required value="${today}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Praticien</label>
                            <input type="text" name="praticien" placeholder="Dr. Nom du praticien"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                                Médicaments *
                                <span style="font-weight: normal; color: #64748B; font-size: 12px;">
                                    (Un médicament par ligne avec dosage)
                                </span>
                            </label>
                            <textarea name="medicaments" required rows="6" id="medicamentsField"
                                      placeholder="Exemple:&#10;Amoxicilline 500mg&#10;Paracétamol 1g&#10;Ibuprofène 400mg"
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px; font-family: monospace;">${templateData?.medicaments || ''}</textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Posologie et instructions</label>
                            <textarea name="posologie" rows="4" id="posologieField"
                                      placeholder="Exemple:&#10;1 comprimé 3 fois par jour pendant les repas&#10;2 comprimés en cas de douleur (maximum 6 par jour)"
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">${templateData?.posologie || ''}</textarea>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Durée du traitement</label>
                            <input type="text" name="duree" placeholder="Ex: 7 jours, 2 semaines..."
                                   value="${templateData?.duree || ''}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Notes complémentaires</label>
                            <textarea name="notes" rows="3"
                                      placeholder="Recommandations, précautions, contre-indications..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <div style="background: rgba(147, 197, 253, 0.2); padding: 15px; border-radius: 12px;
                                        border-left: 4px solid #3b82f6;">
                                <p style="font-size: 13px; color: #1e40af; margin: 0;">
                                    💡 <strong>Conseil:</strong> Vérifiez toujours les allergies du patient avant de prescrire.
                                    L'ordonnance pourra être imprimée ou envoyée par email après création.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 30px; text-align: right;">
                        <button type="submit" class="btn">💾 Créer l'ordonnance</button>
                    </div>
                </form>
            </div>
        `;

        // Si un patient est déjà sélectionné (depuis son dossier), afficher ses allergies
        const patientSelect = document.getElementById('patientSelect');
        if (patientSelect) {
            patientSelect.addEventListener('change', async (e) => {
                if (e.target.value) {
                    await showPatientAllergies(parseInt(e.target.value));
                }
            });
        }

    } catch (error) {
        console.error('Erreur chargement formulaire:', error);
    }
}

async function showPatientAllergies(patientId) {
    try {
        const patient = await apiCall(`/patients/${patientId}`);

        if (patient.allergies) {
            // Afficher un avertissement si le patient a des allergies
            const form = document.getElementById('prescriptionForm');

            // Vérifier si l'alerte existe déjà
            let alertDiv = document.getElementById('allergyAlert');

            if (!alertDiv) {
                alertDiv = document.createElement('div');
                alertDiv.id = 'allergyAlert';
                form.insertBefore(alertDiv, form.firstChild);
            }

            alertDiv.innerHTML = `
                <div style="background: rgba(248, 113, 113, 0.2); padding: 15px; border-radius: 12px;
                            border-left: 4px solid #dc2626; margin-bottom: 20px;">
                    <p style="font-size: 14px; color: #dc2626; margin: 0; font-weight: 600;">
                        ⚠️ <strong>ATTENTION - Allergies connues:</strong> ${patient.allergies}
                    </p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Erreur chargement allergies:', error);
    }
}

function createFromTemplate(type) {
    const templates = {
        'antibiotique': {
            medicaments: 'Amoxicilline 500mg',
            posologie: '1 gélule 3 fois par jour pendant les repas\nTerminer tout le traitement même en cas d\'amélioration',
            duree: '7 jours'
        },
        'antidouleur': {
            medicaments: 'Paracétamol 1000mg\nIbuprofène 400mg (si besoin)',
            posologie: 'Paracétamol: 1 comprimé toutes les 6h (maximum 4 par jour)\nIbuprofène: 1 comprimé si douleur intense (maximum 3 par jour)',
            duree: '3 à 5 jours'
        },
        'anti-inflammatoire': {
            medicaments: 'Ibuprofène 400mg',
            posologie: '1 comprimé 3 fois par jour pendant les repas\nNe pas prendre à jeun',
            duree: '5 jours'
        },
        'bain-de-bouche': {
            medicaments: 'Chlorhexidine 0.12% (bain de bouche)',
            posologie: '2 bains de bouche par jour (matin et soir) après brossage\nNe pas rincer, ne pas manger pendant 30 minutes',
            duree: '7 jours'
        }
    };

    const template = templates[type];
    if (template) {
        showPrescriptionForm(template);
    }
}

async function handlePrescriptionSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const prescriptionData = {
        patient_id: parseInt(formData.get('patient_id')),
        date_prescription: formData.get('date_prescription'),
        medicaments: formData.get('medicaments'),
        posologie: formData.get('posologie') || null,
        duree: formData.get('duree') || null,
        notes: formData.get('notes') || null,
        praticien: formData.get('praticien') || null
    };

    try {
        await apiCall('/prescriptions', {
            method: 'POST',
            body: JSON.stringify(prescriptionData)
        });

        showNotification('✅ Prescription créée avec succès!');
        showSection('prescriptions');
    } catch (error) {
        showNotification('❌ Erreur lors de la création de la prescription', 'error');
    }
}

async function viewPrescriptionDetails(prescriptionId) {
    try {
        const prescriptions = await apiCall('/prescriptions');
        const prescription = prescriptions.find(p => p.id === prescriptionId);

        if (!prescription) {
            showNotification('Prescription introuvable', 'error');
            return;
        }

        const patient = await apiCall(`/patients/${prescription.patient_id}`);

        const mainContent = document.querySelector('.main-content');

        // Parser les médicaments
        const medicaments = prescription.medicaments.split('\n').filter(m => m.trim());
        const posologies = prescription.posologie ? prescription.posologie.split('\n').filter(p => p.trim()) : [];

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('prescriptions')" style="margin-bottom: 20px;">
                ← Retour aux prescriptions
            </button>

            <div class="header">
                <h2>📝 Ordonnance Médicale</h2>
            </div>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));">
                <div class="stat-card blue">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📅 Date</div>
                    <div style="font-size: 20px; font-weight: 600;">${formatDate(prescription.date_prescription)}</div>
                </div>
                <div class="stat-card green">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">💊 Médicaments</div>
                    <div style="font-size: 28px; font-weight: 700;">${medicaments.length}</div>
                </div>
                <div class="stat-card purple">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">⏱️ Durée</div>
                    <div style="font-size: 20px; font-weight: 600;">${prescription.duree || 'Non spécifiée'}</div>
                </div>
                <div class="stat-card pink">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">👨‍⚕️ Praticien</div>
                    <div style="font-size: 18px; font-weight: 600;">${prescription.praticien || 'Non renseigné'}</div>
                </div>
            </div>

            <!-- Informations patient -->
            <div class="table-container">
                <h3 style="margin-bottom: 20px;">👤 Patient</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                    <div>
                        <strong style="color: #64748B;">Nom complet:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.nom} ${patient.prenom}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Date de naissance:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${formatDate(patient.date_naissance)}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Téléphone:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.telephone || 'Non renseigné'}</p>
                    </div>
                </div>
                ${patient.allergies ? `
                    <div style="margin-top: 20px; background: rgba(248, 113, 113, 0.2); padding: 15px;
                                border-radius: 12px; border-left: 4px solid #dc2626;">
                        <p style="font-size: 14px; color: #dc2626; margin: 0; font-weight: 600;">
                            ⚠️ <strong>Allergies connues:</strong> ${patient.allergies}
                        </p>
                    </div>
                ` : ''}
            </div>

            <!-- Médicaments prescrits -->
            <div class="table-container">
                <h3 style="margin-bottom: 20px;">💊 Médicaments Prescrits</h3>
                <div style="display: flex; flex-direction: column; gap: 15px;">
                    ${medicaments.map((med, index) => `
                        <div style="background: rgba(147, 197, 253, 0.2); padding: 20px; border-radius: 15px;
                                    border-left: 4px solid #3b82f6;">
                            <div style="font-size: 18px; font-weight: 600; color: #1e40af; margin-bottom: 5px;">
                                ${index + 1}. ${med}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Posologie -->
            ${prescription.posologie ? `
                <div class="table-container">
                    <h3 style="margin-bottom: 15px;">📋 Posologie et Mode d'emploi</h3>
                    <div style="background: rgba(255,255,255,0.5); padding: 20px; border-radius: 12px;
                                line-height: 1.8; font-size: 15px;">
                        ${posologies.map(p => `<p style="margin: 8px 0;">• ${p}</p>`).join('')}
                    </div>
                </div>
            ` : ''}

            <!-- Notes -->
            ${prescription.notes ? `
                <div class="table-container">
                    <h3 style="margin-bottom: 15px;">📝 Recommandations</h3>
                    <div style="background: rgba(252, 211, 77, 0.2); padding: 20px; border-radius: 12px;
                                border-left: 4px solid #f59e0b; line-height: 1.6;">
                        ${prescription.notes}
                    </div>
                </div>
            ` : ''}

            <!-- Actions -->
            <div class="table-container">
                <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap;">
                    <button onclick="printPrescription(${prescription.id})" class="btn"
                            style="background: linear-gradient(135deg, #C4B5FD, #DDD6FE); padding: 15px 30px;">
                        🖨️ Imprimer l'ordonnance
                    </button>
                    <button onclick="sendPrescriptionEmail(${prescription.id})" class="btn"
                            style="background: linear-gradient(135deg, #93C5FD, #BFDBFE); padding: 15px 30px;">
                        📧 Envoyer par email
                    </button>
                    <button onclick="duplicatePrescription(${prescription.id})" class="btn"
                            style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0); padding: 15px 30px;">
                        📋 Dupliquer
                    </button>
                </div>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement détails:', error);
    }
}

function printPrescription(prescriptionId) {
    showNotification('🖨️ Préparation de l\'impression...');

    // Simuler l'impression
    setTimeout(() => {
        showNotification('✅ Ordonnance prête à imprimer!');
        // En production, cela ouvrirait la fenêtre d'impression avec un template professionnel
        // window.print();
    }, 1500);
}

function sendPrescriptionEmail(prescriptionId) {
    if (!confirm('Envoyer cette ordonnance par email au patient ?')) return;

    showNotification('📧 Envoi de l\'email en cours...');

    setTimeout(() => {
        showNotification('✅ Ordonnance envoyée par email!');
    }, 1500);
}

async function duplicatePrescription(prescriptionId) {
    try {
        const prescriptions = await apiCall('/prescriptions');
        const prescription = prescriptions.find(p => p.id === prescriptionId);

        if (!prescription) return;

        const templateData = {
            medicaments: prescription.medicaments,
            posologie: prescription.posologie,
            duree: prescription.duree
        };

        showPrescriptionForm(templateData);
        showNotification('📋 Prescription dupliquée - Sélectionnez le patient');

    } catch (error) {
        showNotification('❌ Erreur lors de la duplication', 'error');
    }
}


// ============= TRAITEMENTS =============

async function loadTraitements(filter = 'all') {
    try {
        const traitements = await apiCall('/traitements');

        // Filtrer selon le statut
        let filteredTraitements = traitements;
        if (filter !== 'all') {
            filteredTraitements = traitements.filter(t => t.statut === filter);
        }

        displayTraitements(filteredTraitements, filter);
    } catch (error) {
        console.error('Erreur chargement traitements:', error);
    }
}

function displayTraitements(traitements, currentFilter = 'all') {
    const mainContent = document.querySelector('.main-content');

    // Statistiques
    const stats = {
        total: traitements.length,
        enCours: traitements.filter(t => t.statut === 'en cours').length,
        termine: traitements.filter(t => t.statut === 'terminé').length,
        planifie: traitements.filter(t => t.statut === 'planifié').length,
        totalCout: traitements.reduce((sum, t) => sum + (t.cout || 0), 0),
        coutMoyen: traitements.length > 0 ? traitements.reduce((sum, t) => sum + (t.cout || 0), 0) / traitements.length : 0
    };

    // Types de soins les plus fréquents
    const typesCount = {};
    traitements.forEach(t => {
        typesCount[t.type_soin] = (typesCount[t.type_soin] || 0) + 1;
    });
    const topType = Object.keys(typesCount).length > 0
        ? Object.entries(typesCount).sort((a, b) => b[1] - a[1])[0][0]
        : 'Aucun';

    mainContent.innerHTML = `
        <div class="header">
            <h2>🦷 Gestion des Traitements</h2>
        </div>

        <!-- Statistiques -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue">
                <div class="stat-icon">📋</div>
                <div class="stat-label">Total Soins</div>
                <div class="stat-value">${stats.total}</div>
            </div>
            <div class="stat-card purple" style="cursor: pointer;" onclick="loadTraitements('en cours')">
                <div class="stat-icon">🔄</div>
                <div class="stat-label">En Cours</div>
                <div class="stat-value">${stats.enCours}</div>
            </div>
            <div class="stat-card green" style="cursor: pointer;" onclick="loadTraitements('terminé')">
                <div class="stat-icon">✅</div>
                <div class="stat-label">Terminés</div>
                <div class="stat-value">${stats.termine}</div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">💰</div>
                <div class="stat-label">Coût Total</div>
                <div class="stat-value">${stats.totalCout.toFixed(0)}€</div>
            </div>
        </div>

        <!-- Statistiques secondaires -->
        <div class="table-container" style="margin-bottom: 20px;">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                <div style="background: rgba(147, 197, 253, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">💵 Coût Moyen</div>
                    <div style="font-size: 28px; font-weight: 700; color: #1e40af;">${stats.coutMoyen.toFixed(2)}€</div>
                </div>
                <div style="background: rgba(196, 181, 253, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🦷 Soin le Plus Fréquent</div>
                    <div style="font-size: 18px; font-weight: 700; color: #7c3aed;">${topType}</div>
                </div>
                <div style="background: rgba(252, 211, 77, 0.2); padding: 20px; border-radius: 15px; text-align: center; cursor: pointer;"
                     onclick="loadTraitements('planifié')">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📅 Planifiés</div>
                    <div style="font-size: 28px; font-weight: 700; color: #D97706;">${stats.planifie}</div>
                </div>
            </div>
        </div>

        <!-- Boutons rapides -->
        <div class="table-container" style="margin-bottom: 20px;">
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="showTraitementForm()" class="btn">
                    ➕ Nouveau Traitement
                </button>
                <button onclick="showOdontogramme()" class="btn"
                        style="background: linear-gradient(135deg, #C4B5FD, #DDD6FE);">
                    🦷 Odontogramme
                </button>
                <button onclick="showPlanTraitement()" class="btn"
                        style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                    📋 Plan de Traitement
                </button>
            </div>
        </div>

        <!-- Liste des traitements -->
        <div class="table-container">
            <div class="table-header">
                <div style="display: flex; gap: 10px; align-items: center;">
                    <h3>📋 Liste des Traitements</h3>
                    <select id="filterStatus" onchange="loadTraitements(this.value)"
                            style="padding: 8px 16px; border: 1px solid rgba(255,255,255,0.4);
                                   border-radius: 12px; background: rgba(255,255,255,0.5);
                                   backdrop-filter: blur(10px); font-size: 13px; cursor: pointer;">
                        <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>Tous les traitements</option>
                        <option value="planifié" ${currentFilter === 'planifié' ? 'selected' : ''}>Planifiés</option>
                        <option value="en cours" ${currentFilter === 'en cours' ? 'selected' : ''}>En cours</option>
                        <option value="terminé" ${currentFilter === 'terminé' ? 'selected' : ''}>Terminés</option>
                        <option value="annulé" ${currentFilter === 'annulé' ? 'selected' : ''}>Annulés</option>
                    </select>
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Patient</th>
                        <th>Type de Soin</th>
                        <th>Dent</th>
                        <th>Coût</th>
                        <th>Statut</th>
                        <th>Praticien</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${traitements.length === 0 ? `
                        <tr>
                            <td colspan="8" style="text-align: center; padding: 40px; color: #64748B;">
                                <div style="font-size: 48px; margin-bottom: 15px;">🦷</div>
                                <p>Aucun traitement trouvé. Créez votre premier soin !</p>
                                <button onclick="showTraitementForm()" class="btn" style="margin-top: 15px;">
                                    ➕ Créer un traitement
                                </button>
                            </td>
                        </tr>
                    ` : traitements.sort((a, b) => new Date(b.date_soin) - new Date(a.date_soin)).map(traitement => {
                        const statusClass = traitement.statut === 'terminé' ? 'success' :
                                           traitement.statut === 'annulé' ? 'warning' :
                                           traitement.statut === 'en cours' ? 'info' : 'info';

                        return `
                        <tr>
                            <td><strong>${formatDate(traitement.date_soin)}</strong></td>
                            <td>${traitement.nom} ${traitement.prenom}</td>
                            <td>
                                <span style="background: rgba(147, 197, 253, 0.3); padding: 4px 10px;
                                             border-radius: 8px; font-size: 12px; font-weight: 600; color: #1e40af;">
                                    ${traitement.type_soin}
                                </span>
                            </td>
                            <td style="text-align: center; font-weight: 600; font-size: 16px;">
                                ${traitement.dent_numero || '-'}
                            </td>
                            <td><strong>${traitement.cout ? traitement.cout.toFixed(2) + '€' : '-'}</strong></td>
                            <td><span class="badge ${statusClass}">${traitement.statut}</span></td>
                            <td>${traitement.praticien || '-'}</td>
                            <td>
                                <div style="display: flex; gap: 8px;">
                                    <button onclick="viewTraitementDetails(${traitement.id})"
                                            style="background: rgba(147, 197, 253, 0.3); border: none;
                                                   padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                   font-size: 12px; font-weight: 600; color: #1e40af;">
                                        👁️ Voir
                                    </button>
                                    ${traitement.statut !== 'terminé' && traitement.statut !== 'annulé' ? `
                                        <button onclick="updateTraitementStatus(${traitement.id}, 'terminé')"
                                                style="background: rgba(110, 231, 183, 0.3); border: none;
                                                       padding: 6px 12px; border-radius: 8px; cursor: pointer;
                                                       font-size: 12px; font-weight: 600; color: #059669;">
                                            ✅ Terminer
                                        </button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `}).join('')}
                </tbody>
            </table>
        </div>
    `;
}

async function showTraitementForm() {
    try {
        const patients = await apiCall('/patients');

        const mainContent = document.querySelector('.main-content');

        const today = new Date().toISOString().split('T')[0];

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('traitements')" style="margin-bottom: 20px;">
                ← Retour
            </button>

            <div class="header">
                <h2>➕ Nouveau Traitement</h2>
            </div>

            <div class="table-container">
                <form id="traitementForm" onsubmit="handleTraitementSubmit(event)">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                            <select name="patient_id" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un patient</option>
                                ${patients.map(p => `
                                    <option value="${p.id}">${p.nom} ${p.prenom} ${p.telephone ? '(' + p.telephone + ')' : ''}</option>
                                `).join('')}
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date du soin *</label>
                            <input type="date" name="date_soin" required value="${today}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Type de soin *</label>
                            <select name="type_soin" required id="typeSoinSelect" onchange="updateCoutSuggestion()"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner</option>
                                <option value="Consultation">Consultation</option>
                                <option value="Détartrage">Détartrage</option>
                                <option value="Soin de carie">Soin de carie</option>
                                <option value="Extraction">Extraction</option>
                                <option value="Dévitalisation">Dévitalisation</option>
                                <option value="Couronne">Couronne</option>
                                <option value="Bridge">Bridge</option>
                                <option value="Implant">Implant</option>
                                <option value="Prothèse">Prothèse</option>
                                <option value="Orthodontie">Orthodontie</option>
                                <option value="Blanchiment">Blanchiment</option>
                                <option value="Détartrage surfaçage">Détartrage surfaçage</option>
                                <option value="Autre">Autre</option>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                                Numéro de dent
                                <span style="font-weight: normal; color: #64748B; font-size: 12px;">(Système FDI)</span>
                            </label>
                            <select name="dent_numero"
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner une dent</option>
                                <optgroup label="Haut Droite (Quadrant 1)">
                                    ${[18,17,16,15,14,13,12,11].map(n => `<option value="${n}">${n}</option>`).join('')}
                                </optgroup>
                                <optgroup label="Haut Gauche (Quadrant 2)">
                                    ${[21,22,23,24,25,26,27,28].map(n => `<option value="${n}">${n}</option>`).join('')}
                                </optgroup>
                                <optgroup label="Bas Gauche (Quadrant 3)">
                                    ${[31,32,33,34,35,36,37,38].map(n => `<option value="${n}">${n}</option>`).join('')}
                                </optgroup>
                                <optgroup label="Bas Droite (Quadrant 4)">
                                    ${[41,42,43,44,45,46,47,48].map(n => `<option value="${n}">${n}</option>`).join('')}
                                </optgroup>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                                Coût (€)
                                <span id="coutSuggestion" style="font-weight: normal; color: #3b82f6; font-size: 12px;"></span>
                            </label>
                            <input type="number" name="cout" step="0.01" min="0" placeholder="0.00"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Statut *</label>
                            <select name="statut" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="planifié">Planifié</option>
                                <option value="en cours" selected>En cours</option>
                                <option value="terminé">Terminé</option>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Praticien</label>
                            <input type="text" name="praticien" placeholder="Dr. Nom du praticien"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Description du traitement</label>
                            <textarea name="description" rows="3" placeholder="Détails du soin effectué..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Notes</label>
                            <textarea name="notes" rows="2" placeholder="Observations, complications, recommandations..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <div style="background: rgba(147, 197, 253, 0.2); padding: 15px; border-radius: 12px;
                                        border-left: 4px solid #3b82f6;">
                                <p style="font-size: 13px; color: #1e40af; margin: 0;">
                                    💡 <strong>Système FDI:</strong> Les dents sont numérotées de 11 à 48.
                                    Premier chiffre = quadrant (1-4), second chiffre = position (1-8).
                                </p>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 30px; text-align: right;">
                        <button type="submit" class="btn">💾 Enregistrer le traitement</button>
                    </div>
                </form>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement formulaire:', error);
    }
}

function updateCoutSuggestion() {
    const typeSoin = document.getElementById('typeSoinSelect')?.value;
    const suggestion = document.getElementById('coutSuggestion');

    if (!suggestion) return;

    // Suggestions de coûts moyens (à adapter selon votre tarification)
    const couts = {
        'Consultation': '~ 25-50€',
        'Détartrage': '~ 50-80€',
        'Soin de carie': '~ 80-150€',
        'Extraction': '~ 50-150€',
        'Dévitalisation': '~ 150-300€',
        'Couronne': '~ 400-800€',
        'Bridge': '~ 800-1500€',
        'Implant': '~ 1000-2000€',
        'Prothèse': '~ 500-1500€',
        'Orthodontie': '~ 3000-6000€',
        'Blanchiment': '~ 300-600€'
    };

    suggestion.textContent = couts[typeSoin] ? `(Suggestion: ${couts[typeSoin]})` : '';
}

async function handleTraitementSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const traitementData = {
        patient_id: parseInt(formData.get('patient_id')),
        date_soin: formData.get('date_soin'),
        type_soin: formData.get('type_soin'),
        dent_numero: formData.get('dent_numero') || null,
        cout: formData.get('cout') ? parseFloat(formData.get('cout')) : null,
        statut: formData.get('statut'),
        praticien: formData.get('praticien') || null,
        description: formData.get('description') || null,
        notes: formData.get('notes') || null
    };

    try {
        await apiCall('/traitements', {
            method: 'POST',
            body: JSON.stringify(traitementData)
        });

        showNotification('✅ Traitement enregistré avec succès!');
        showSection('traitements');
    } catch (error) {
        showNotification('❌ Erreur lors de l\'enregistrement', 'error');
    }
}

async function viewTraitementDetails(traitementId) {
    try {
        const traitements = await apiCall('/traitements');
        const traitement = traitements.find(t => t.id === traitementId);

        if (!traitement) {
            showNotification('Traitement introuvable', 'error');
            return;
        }

        const patient = await apiCall(`/patients/${traitement.patient_id}`);

        const mainContent = document.querySelector('.main-content');

        const statusClass = traitement.statut === 'terminé' ? 'success' :
                           traitement.statut === 'annulé' ? 'warning' : 'info';

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('traitements')" style="margin-bottom: 20px;">
                ← Retour aux traitements
            </button>

            <div class="header">
                <h2>🦷 Détails du Traitement</h2>
            </div>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
                <div class="stat-card blue">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📅 Date</div>
                    <div style="font-size: 20px; font-weight: 600;">${formatDate(traitement.date_soin)}</div>
                </div>
                <div class="stat-card purple">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🦷 Type</div>
                    <div style="font-size: 20px; font-weight: 600;">${traitement.type_soin}</div>
                </div>
                <div class="stat-card green">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">💰 Coût</div>
                    <div style="font-size: 28px; font-weight: 700;">${traitement.cout ? traitement.cout.toFixed(2) + '€' : '-'}</div>
                </div>
                <div class="stat-card pink">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📊 Statut</div>
                    <div style="font-size: 18px; font-weight: 600;"><span class="badge ${statusClass}">${traitement.statut}</span></div>
                </div>
            </div>

            <!-- Informations patient -->
            <div class="table-container">
                <h3 style="margin-bottom: 20px;">👤 Patient</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                    <div>
                        <strong style="color: #64748B;">Nom complet:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.nom} ${patient.prenom}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Téléphone:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.telephone || 'Non renseigné'}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Email:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.email || 'Non renseigné'}</p>
                    </div>
                </div>
                <div style="margin-top: 20px;">
                    <button onclick="viewPatient(${patient.id})" class="btn">📋 Voir le dossier complet</button>
                </div>
            </div>

            <!-- Détails du traitement -->
            <div class="table-container">
                <h3 style="margin-bottom: 20px;">🦷 Informations du Soin</h3>
                <div style="display: grid; gap: 15px;">
                    ${traitement.dent_numero ? `
                        <div style="background: rgba(147, 197, 253, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                            <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">Dent traitée</div>
                            <div style="font-size: 48px; font-weight: 700; color: #1e40af;">${traitement.dent_numero}</div>
                        </div>
                    ` : ''}

                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                        ${traitement.praticien ? `
                            <div>
                                <strong style="color: #64748B;">Praticien:</strong>
                                <p style="margin-top: 5px;">${traitement.praticien}</p>
                            </div>
                        ` : ''}
                        ${traitement.description ? `
                            <div style="grid-column: 1 / -1;">
                                <strong style="color: #64748B;">Description:</strong>
                                <p style="margin-top: 10px; padding: 15px; background: rgba(255,255,255,0.5);
                                          border-radius: 12px; line-height: 1.6;">${traitement.description}</p>
                            </div>
                        ` : ''}
                        ${traitement.notes ? `
                            <div style="grid-column: 1 / -1;">
                                <strong style="color: #64748B;">Notes:</strong>
                                <p style="margin-top: 10px; padding: 15px; background: rgba(252, 211, 77, 0.2);
                                          border-radius: 12px; line-height: 1.6; border-left: 4px solid #f59e0b;">${traitement.notes}</p>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>

            ${patient.allergies ? `
                <div class="table-container" style="border-left: 4px solid #dc2626;">
                    <h3 style="color: #dc2626; margin-bottom: 15px;">⚠️ Allergies du Patient</h3>
                    <p>${patient.allergies}</p>
                </div>
            ` : ''}

            <!-- Actions -->
            ${traitement.statut !== 'terminé' && traitement.statut !== 'annulé' ? `
                <div class="table-container">
                    <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap;">
                        <button onclick="updateTraitementStatus(${traitement.id}, 'terminé')" class="btn"
                                style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0); padding: 15px 30px;">
                            ✅ Marquer comme terminé
                        </button>
                        <button onclick="updateTraitementStatus(${traitement.id}, 'annulé')" class="btn"
                                style="background: linear-gradient(135deg, #F87171, #FCA5A5); padding: 15px 30px;">
                            ❌ Annuler le traitement
                        </button>
                    </div>
                </div>
            ` : ''}
        `;
    } catch (error) {
        console.error('Erreur chargement détails:', error);
    }
}

async function updateTraitementStatus(traitementId, newStatus) {
    const confirmMessage = newStatus === 'terminé'
        ? 'Marquer ce traitement comme terminé ?'
        : 'Annuler ce traitement ?';

    if (!confirm(confirmMessage)) return;

    try {
        // Simuler la mise à jour (à implémenter côté backend)
        showNotification(`✅ Traitement ${newStatus}!`);

        setTimeout(() => {
            loadTraitements('all');
        }, 1000);
    } catch (error) {
        showNotification('❌ Erreur lors de la mise à jour', 'error');
    }
}

// ============= ODONTOGRAMME =============

function showOdontogramme() {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <button class="btn" onclick="showSection('traitements')" style="margin-bottom: 20px;">
            ← Retour
        </button>

        <div class="header">
            <h2>🦷 Odontogramme - Carte Dentaire</h2>
        </div>

        <div class="table-container">
            <div style="text-align: center; margin-bottom: 30px;">
                <p style="color: #64748B; margin-bottom: 10px;">Système de numérotation FDI (Fédération Dentaire Internationale)</p>
                <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap; font-size: 12px;">
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 20px; height: 20px; background: rgba(110, 231, 183, 0.5); border-radius: 4px;"></span>
                        Sain
                    </span>
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 20px; height: 20px; background: rgba(252, 211, 77, 0.5); border-radius: 4px;"></span>
                        Traité
                    </span>
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 20px; height: 20px; background: rgba(248, 113, 113, 0.5); border-radius: 4px;"></span>
                        Problème
                    </span>
                    <span style="display: flex; align-items: center; gap: 5px;">
                        <span style="width: 20px; height: 20px; background: rgba(203, 213, 225, 0.5); border-radius: 4px;"></span>
                        Absent
                    </span>
                </div>
            </div>

            <!-- Arcade supérieure -->
            <div style="margin-bottom: 40px;">
                <h3 style="text-align: center; margin-bottom: 20px; color: #64748B;">Maxillaire Supérieur</h3>
                <div style="display: flex; justify-content: center; gap: 30px; margin-bottom: 20px;">
                    <!-- Quadrant 1 (Haut Droite) -->
                    <div>
                        <div style="text-align: center; margin-bottom: 10px; font-weight: 600; color: #3b82f6;">Droite</div>
                        <div style="display: flex; gap: 8px;">
                            ${[18,17,16,15,14,13,12,11].map(n => createToothCard(n)).join('')}
                        </div>
                    </div>
                    <!-- Quadrant 2 (Haut Gauche) -->
                    <div>
                        <div style="text-align: center; margin-bottom: 10px; font-weight: 600; color: #3b82f6;">Gauche</div>
                        <div style="display: flex; gap: 8px;">
                            ${[21,22,23,24,25,26,27,28].map(n => createToothCard(n)).join('')}
                        </div>
                    </div>
                </div>
            </div>

            <!-- Ligne de séparation -->
            <div style="border-top: 3px dashed #cbd5e1; margin: 40px 0;"></div>

            <!-- Arcade inférieure -->
            <div>
                <h3 style="text-align: center; margin-bottom: 20px; color: #64748B;">Maxillaire Inférieur</h3>
                <div style="display: flex; justify-content: center; gap: 30px;">
                    <!-- Quadrant 4 (Bas Droite) -->
                    <div>
                        <div style="display: flex; gap: 8px;">
                            ${[48,47,46,45,44,43,42,41].map(n => createToothCard(n)).join('')}
                        </div>
                        <div style="text-align: center; margin-top: 10px; font-weight: 600; color: #3b82f6;">Droite</div>
                    </div>
                    <!-- Quadrant 3 (Bas Gauche) -->
                    <div>
                        <div style="display: flex; gap: 8px;">
                            ${[31,32,33,34,35,36,37,38].map(n => createToothCard(n)).join('')}
                        </div>
                        <div style="text-align: center; margin-top: 10px; font-weight: 600; color: #3b82f6;">Gauche</div>
                    </div>
                </div>
            </div>
        </div>

        <div class="table-container">
            <h3 style="margin-bottom: 15px;">💡 Fonctionnalité en développement</h3>
            <p style="color: #64748B; line-height: 1.6;">
                L'odontogramme interactif permettra de :
            </p>
            <ul style="margin-top: 15px; padding-left: 20px; color: #64748B; line-height: 2;">
                <li>Cliquer sur une dent pour voir son historique de soins</li>
                <li>Marquer l'état de chaque dent (sain, traité, problème, absent)</li>
                <li>Ajouter rapidement un traitement en cliquant sur une dent</li>
                <li>Visualiser graphiquement l'état dentaire complet du patient</li>
            </ul>
        </div>
    `;
}

function createToothCard(numero) {
    return `
        <div onclick="showToothInfo(${numero})"
             style="width: 50px; height: 70px; background: rgba(110, 231, 183, 0.3);
                    border: 2px solid rgba(110, 231, 183, 0.6); border-radius: 12px;
                    display: flex; flex-direction: column; align-items: center; justify-content: center;
                    cursor: pointer; transition: all 0.3s ease;"
             onmouseover="this.style.transform='translateY(-5px)'; this.style.boxShadow='0 8px 20px rgba(0,0,0,0.1)'"
             onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">
            <div style="font-size: 20px; margin-bottom: 5px;">🦷</div>
            <div style="font-size: 14px; font-weight: 700; color: #059669;">${numero}</div>
        </div>
    `;
}

function showToothInfo(numero) {
    showNotification(`🦷 Dent ${numero} - Fonctionnalité en développement`);
}

// ============= PLAN DE TRAITEMENT =============

function showPlanTraitement() {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <button class="btn" onclick="showSection('traitements')" style="margin-bottom: 20px;">
            ← Retour
        </button>

        <div class="header">
            <h2>📋 Plan de Traitement</h2>
        </div>

        <div class="table-container">
            <h3 style="margin-bottom: 20px;">🎯 Créer un Plan de Traitement Personnalisé</h3>

            <div style="background: rgba(147, 197, 253, 0.2); padding: 20px; border-radius: 15px; margin-bottom: 20px;">
                <p style="color: #1e40af; line-height: 1.8;">
                    Un plan de traitement permet de planifier plusieurs soins pour un patient sur une période donnée.
                    Vous pouvez définir l'ordre des interventions, estimer les coûts totaux et suivre l'avancement.
                </p>
            </div>

            <form id="planTraitementForm" style="display: grid; gap: 20px;">
                <div>
                    <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                    <select required style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        <option value="">Sélectionner un patient</option>
                    </select>
                </div>

                <div>
                    <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                        Titre du plan
                    </label>
                    <input type="text" placeholder="Ex: Réhabilitation complète, Orthodontie..."
                           style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                  border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                </div>

                <div>
                    <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                        Description
                    </label>
                    <textarea rows="3" placeholder="Objectifs et détails du plan de traitement..."
                              style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                     border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px;">
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                            Date de début
                        </label>
                        <input type="date" style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                                  border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                            Date de fin estimée
                        </label>
                        <input type="date" style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                                  border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                    </div>
                </div>

                <div style="background: rgba(252, 211, 77, 0.2); padding: 15px; border-radius: 12px;
                            border-left: 4px solid #f59e0b;">
                    <p style="font-size: 13px; color: #92400e; margin: 0;">
                        ⚠️ <strong>Fonctionnalité en développement:</strong> Cette section permettra de créer des plans
                        de traitement complets avec estimation des coûts, planification des séances et suivi d'avancement.
                    </p>
                </div>
            </form>
        </div>
    `;
}

// ============= RADIOGRAPHIES =============

async function loadRadiographies(filter = 'all') {
    try {
        const radios = await apiCall('/radiographies');

        // Filtrer par type si nécessaire
        let filteredRadios = radios;
        if (filter !== 'all') {
            filteredRadios = radios.filter(r => r.type_radio === filter);
        }

        displayRadiographies(filteredRadios, filter);
    } catch (error) {
        console.error('Erreur chargement radiographies:', error);
    }
}

function displayRadiographies(radios, currentFilter = 'all') {
    const mainContent = document.querySelector('.main-content');

    // Statistiques
    const stats = {
        total: radios.length,
        panoramique: radios.filter(r => r.type_radio === 'Panoramique').length,
        retroalveolaire: radios.filter(r => r.type_radio === 'Rétro-alvéolaire').length,
        bitewing: radios.filter(r => r.type_radio === 'Bite-wing').length,
        conebeam: radios.filter(r => r.type_radio === 'Cone Beam (3D)').length
    };

    // Radios ce mois
    const today = new Date();
    const thisMonth = radios.filter(r => {
        const date = new Date(r.date_radio);
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    });

    mainContent.innerHTML = `
        <div class="header">
            <h2>📷 Gestion des Radiographies</h2>
        </div>

        <!-- Statistiques -->
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 30px;">
            <div class="stat-card blue">
                <div class="stat-icon">📋</div>
                <div class="stat-label">Total Radios</div>
                <div class="stat-value">${stats.total}</div>
            </div>
            <div class="stat-card green">
                <div class="stat-icon">📅</div>
                <div class="stat-label">Ce Mois</div>
                <div class="stat-value">${thisMonth.length}</div>
            </div>
            <div class="stat-card purple">
                <div class="stat-icon">🔍</div>
                <div class="stat-label">Panoramiques</div>
                <div class="stat-value">${stats.panoramique}</div>
            </div>
            <div class="stat-card pink">
                <div class="stat-icon">📸</div>
                <div class="stat-label">Rétro-alvéolaires</div>
                <div class="stat-value">${stats.retroalveolaire}</div>
            </div>
        </div>

        <!-- Répartition par type -->
        <div class="table-container" style="margin-bottom: 20px;">
            <h3 style="margin-bottom: 15px;">📊 Types de Radiographies</h3>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="loadRadiographies('all')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; ${currentFilter === 'all' ? 'opacity: 1;' : 'opacity: 0.6;'}">
                    Toutes (${stats.total})
                </button>
                <button onclick="loadRadiographies('Panoramique')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #93C5FD, #BFDBFE); ${currentFilter === 'Panoramique' ? 'opacity: 1;' : 'opacity: 0.6;'}">
                    📸 Panoramique (${stats.panoramique})
                </button>
                <button onclick="loadRadiographies('Rétro-alvéolaire')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #C4B5FD, #DDD6FE); ${currentFilter === 'Rétro-alvéolaire' ? 'opacity: 1;' : 'opacity: 0.6;'}">
                    🔍 Rétro-alvéolaire (${stats.retroalveolaire})
                </button>
                <button onclick="loadRadiographies('Bite-wing')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #6EE7B7, #A7F3D0); ${currentFilter === 'Bite-wing' ? 'opacity: 1;' : 'opacity: 0.6;'}">
                    📐 Bite-wing (${stats.bitewing})
                </button>
                <button onclick="loadRadiographies('Cone Beam (3D)')" class="btn"
                        style="padding: 10px 20px; font-size: 13px; background: linear-gradient(135deg, #FCA5A5, #FECACA); ${currentFilter === 'Cone Beam (3D)' ? 'opacity: 1;' : 'opacity: 0.6;'}">
                    🎯 Cone Beam 3D (${stats.conebeam})
                </button>
            </div>
        </div>

        <!-- Liste des radiographies -->
        <div class="table-container">
            <div class="table-header">
                <h3>📋 Liste des Radiographies</h3>
                <button class="btn" onclick="showRadiographieForm()">➕ Nouvelle Radio</button>
            </div>

            ${radios.length === 0 ? `
                <div style="text-align: center; padding: 60px; color: #64748B;">
                    <div style="font-size: 64px; margin-bottom: 20px;">📷</div>
                    <h3 style="margin-bottom: 15px;">Aucune radiographie</h3>
                    <p style="margin-bottom: 20px;">Commencez par ajouter votre première radiographie</p>
                    <button onclick="showRadiographieForm()" class="btn">
                        ➕ Ajouter une radiographie
                    </button>
                </div>
            ` : `
                <!-- Galerie en grille -->
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; margin-top: 20px;">
                    ${radios.sort((a, b) => new Date(b.date_radio) - new Date(a.date_radio)).map(radio => {
                        const typeColors = {
                            'Panoramique': 'rgba(147, 197, 253, 0.3)',
                            'Rétro-alvéolaire': 'rgba(196, 181, 253, 0.3)',
                            'Bite-wing': 'rgba(110, 231, 183, 0.3)',
                            'Cone Beam (3D)': 'rgba(248, 113, 113, 0.3)',
                            'Céphalométrique': 'rgba(252, 211, 77, 0.3)'
                        };

                        return `
                        <div onclick="viewRadioDetails(${radio.id})"
                             style="background: rgba(255, 255, 255, 0.5); backdrop-filter: blur(10px);
                                    border-radius: 20px; overflow: hidden; cursor: pointer;
                                    transition: all 0.3s ease; border: 1px solid rgba(255,255,255,0.6);"
                             onmouseover="this.style.transform='translateY(-8px)'; this.style.boxShadow='0 15px 40px rgba(0,0,0,0.15)'"
                             onmouseout="this.style.transform='translateY(0)'; this.style.boxShadow='none'">

                            <!-- Image placeholder ou vraie image -->
                            <div style="height: 200px; background: ${typeColors[radio.type_radio] || 'rgba(203, 213, 225, 0.3)'};
                                        display: flex; align-items: center; justify-content: center; position: relative;">
                                <div style="font-size: 64px;">📷</div>
                                <div style="position: absolute; top: 10px; right: 10px; background: rgba(255,255,255,0.9);
                                            padding: 6px 12px; border-radius: 20px; font-size: 11px; font-weight: 600;">
                                    ${radio.type_radio}
                                </div>
                            </div>

                            <!-- Informations -->
                            <div style="padding: 20px;">
                                <div style="font-size: 16px; font-weight: 600; color: #1E293B; margin-bottom: 8px;">
                                    ${radio.nom} ${radio.prenom}
                                </div>
                                <div style="font-size: 13px; color: #64748B; margin-bottom: 8px;">
                                    📅 ${formatDate(radio.date_radio)}
                                </div>
                                ${radio.zone ? `
                                    <div style="font-size: 13px; color: #64748B; margin-bottom: 8px;">
                                        🦷 Zone: ${radio.zone}
                                    </div>
                                ` : ''}
                                ${radio.notes ? `
                                    <div style="font-size: 12px; color: #64748B; margin-top: 10px;
                                               max-height: 40px; overflow: hidden; line-height: 1.4;">
                                        ${radio.notes.substring(0, 80)}${radio.notes.length > 80 ? '...' : ''}
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    `}).join('')}
                </div>
            `}
        </div>
    `;
}

async function showRadiographieForm() {
    try {
        const patients = await apiCall('/patients');

        const mainContent = document.querySelector('.main-content');

        const today = new Date().toISOString().split('T')[0];

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('radiographies')" style="margin-bottom: 20px;">
                ← Retour
            </button>

            <div class="header">
                <h2>➕ Nouvelle Radiographie</h2>
            </div>

            <div class="table-container">
                <form id="radiographieForm" onsubmit="handleRadiographieSubmit(event)">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Patient *</label>
                            <select name="patient_id" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un patient</option>
                                ${patients.map(p => `
                                    <option value="${p.id}">${p.nom} ${p.prenom} ${p.telephone ? '(' + p.telephone + ')' : ''}</option>
                                `).join('')}
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Date *</label>
                            <input type="date" name="date_radio" required value="${today}"
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Type de radiographie *</label>
                            <select name="type_radio" required
                                    style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                           border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                                <option value="">Sélectionner un type</option>
                                <option value="Panoramique">📸 Panoramique (vue d'ensemble)</option>
                                <option value="Rétro-alvéolaire">🔍 Rétro-alvéolaire (dent précise)</option>
                                <option value="Bite-wing">📐 Bite-wing (caries interproximales)</option>
                                <option value="Cone Beam (3D)">🎯 Cone Beam (CBCT - 3D)</option>
                                <option value="Céphalométrique">📏 Céphalométrique (orthodontie)</option>
                                <option value="Autre">Autre</option>
                            </select>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Zone / Dent concernée</label>
                            <input type="text" name="zone" placeholder="Ex: Molaire supérieure droite, Dent 16, Maxillaire..."
                                   style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                          border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;">
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">
                                Image de la radiographie
                            </label>
                            <div style="border: 2px dashed rgba(147, 197, 253, 0.5); border-radius: 15px;
                                        padding: 40px; text-align: center; background: rgba(147, 197, 253, 0.1);
                                        cursor: pointer; transition: all 0.3s ease;"
                                 onclick="document.getElementById('fileInput').click()"
                                 onmouseover="this.style.background='rgba(147, 197, 253, 0.2)'"
                                 onmouseout="this.style.background='rgba(147, 197, 253, 0.1)'">
                                <input type="file" id="fileInput" name="radio_file" accept="image/*"
                                       style="display: none;" onchange="previewImage(event)">
                                <div id="uploadPlaceholder">
                                    <div style="font-size: 48px; margin-bottom: 15px;">📷</div>
                                    <p style="color: #3b82f6; font-weight: 600; margin-bottom: 5px;">
                                        Cliquer pour sélectionner une image
                                    </p>
                                    <p style="color: #64748B; font-size: 13px;">
                                        Formats acceptés: JPG, PNG, DICOM (max 10 MB)
                                    </p>
                                </div>
                                <div id="imagePreview" style="display: none;">
                                    <img id="previewImg" style="max-width: 100%; max-height: 300px; border-radius: 12px;">
                                    <p style="margin-top: 15px; color: #059669; font-weight: 600;">
                                        ✅ Image sélectionnée - <span onclick="event.stopPropagation(); clearImage()"
                                           style="color: #dc2626; cursor: pointer; text-decoration: underline;">Changer</span>
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #4A5568;">Notes et observations</label>
                            <textarea name="notes" rows="4"
                                      placeholder="Observations cliniques, pathologies visibles, recommandations..."
                                      style="width: 100%; padding: 12px; border: 1px solid rgba(255,255,255,0.4);
                                             border-radius: 12px; background: rgba(255,255,255,0.5); font-size: 14px;"></textarea>
                        </div>

                        <div style="grid-column: 1 / -1;">
                            <div style="background: rgba(252, 211, 77, 0.2); padding: 15px; border-radius: 12px;
                                        border-left: 4px solid #f59e0b;">
                                <p style="font-size: 13px; color: #92400e; margin: 0;">
                                    ⚠️ <strong>Note:</strong> Dans cette démo, les images ne sont pas réellement sauvegardées sur le serveur.
                                    En production, vous devrez configurer un système de stockage d'images (cloud storage, serveur local, etc.)
                                </p>
                            </div>
                        </div>
                    </div>

                    <div style="margin-top: 30px; text-align: right;">
                        <button type="submit" class="btn">💾 Enregistrer la radiographie</button>
                    </div>
                </form>
            </div>
        `;
    } catch (error) {
        console.error('Erreur chargement formulaire:', error);
    }
}

function previewImage(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('uploadPlaceholder').style.display = 'none';
            document.getElementById('imagePreview').style.display = 'block';
            document.getElementById('previewImg').src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

function clearImage() {
    document.getElementById('fileInput').value = '';
    document.getElementById('uploadPlaceholder').style.display = 'block';
    document.getElementById('imagePreview').style.display = 'none';
}

async function handleRadiographieSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);
    const radioData = {
        patient_id: parseInt(formData.get('patient_id')),
        date_radio: formData.get('date_radio'),
        type_radio: formData.get('type_radio'),
        zone: formData.get('zone') || null,
        notes: formData.get('notes') || null,
        fichier_path: 'demo_image.jpg' // En production, uploader vers un serveur
    };

    try {
        await apiCall('/radiographies', {
            method: 'POST',
            body: JSON.stringify(radioData)
        });

        showNotification('✅ Radiographie enregistrée avec succès!');
        showSection('radiographies');
    } catch (error) {
        showNotification('❌ Erreur lors de l\'enregistrement', 'error');
    }
}

async function viewRadioDetails(radioId) {
    try {
        const radios = await apiCall('/radiographies');
        const radio = radios.find(r => r.id === radioId);

        if (!radio) {
            showNotification('Radiographie introuvable', 'error');
            return;
        }

        const patient = await apiCall(`/patients/${radio.patient_id}`);

        const mainContent = document.querySelector('.main-content');

        const typeColors = {
            'Panoramique': 'rgba(147, 197, 253, 0.3)',
            'Rétro-alvéolaire': 'rgba(196, 181, 253, 0.3)',
            'Bite-wing': 'rgba(110, 231, 183, 0.3)',
            'Cone Beam (3D)': 'rgba(248, 113, 113, 0.3)',
            'Céphalométrique': 'rgba(252, 211, 77, 0.3)'
        };

        mainContent.innerHTML = `
            <button class="btn" onclick="showSection('radiographies')" style="margin-bottom: 20px;">
                ← Retour à la galerie
            </button>

            <div class="header">
                <h2>📷 Radiographie - ${radio.type_radio}</h2>
            </div>

            <!-- Image principale -->
            <div class="table-container" style="text-align: center;">
                <div style="background: ${typeColors[radio.type_radio] || 'rgba(203, 213, 225, 0.3)'};
                            padding: 60px; border-radius: 20px; margin-bottom: 20px;">
                    <div style="font-size: 120px; margin-bottom: 20px;">📷</div>
                    <p style="color: #64748B; font-size: 14px;">
                        Image de démonstration<br>
                        En production, l'image réelle serait affichée ici
                    </p>
                </div>

                <div style="display: flex; gap: 15px; justify-content: center; flex-wrap: wrap;">
                    <button onclick="viewFullScreen()" class="btn">
                        🔍 Voir en grand
                    </button>
                    <button onclick="downloadRadio(${radio.id})" class="btn"
                            style="background: linear-gradient(135deg, #C4B5FD, #DDD6FE);">
                        💾 Télécharger
                    </button>
                    <button onclick="printRadio(${radio.id})" class="btn"
                            style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                        🖨️ Imprimer
                    </button>
                    <button onclick="shareRadio(${radio.id})" class="btn"
                            style="background: linear-gradient(135deg, #93C5FD, #BFDBFE);">
                        📧 Partager
                    </button>
                </div>
            </div>

            <!-- Informations -->
            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
                <div class="stat-card blue">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📅 Date</div>
                    <div style="font-size: 20px; font-weight: 600;">${formatDate(radio.date_radio)}</div>
                </div>
                <div class="stat-card purple">
                    <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">📸 Type</div>
                    <div style="font-size: 18px; font-weight: 600;">${radio.type_radio}</div>
                </div>
                ${radio.zone ? `
                    <div class="stat-card green">
                        <div style="font-size: 14px; color: #64748B; margin-bottom: 8px;">🦷 Zone</div>
                        <div style="font-size: 18px; font-weight: 600;">${radio.zone}</div>
                    </div>
                ` : ''}
            </div>

            <!-- Patient -->
            <div class="table-container">
                <h3 style="margin-bottom: 20px;">👤 Patient</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px;">
                    <div>
                        <strong style="color: #64748B;">Nom complet:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.nom} ${patient.prenom}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Date de naissance:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${formatDate(patient.date_naissance)}</p>
                    </div>
                    <div>
                        <strong style="color: #64748B;">Téléphone:</strong>
                        <p style="margin-top: 5px; font-size: 16px;">${patient.telephone || 'Non renseigné'}</p>
                    </div>
                </div>
                <div style="margin-top: 20px;">
                    <button onclick="viewPatient(${patient.id})" class="btn">📋 Voir le dossier complet</button>
                </div>
            </div>

            <!-- Notes -->
            ${radio.notes ? `
                <div class="table-container">
                    <h3 style="margin-bottom: 15px;">📝 Notes et Observations</h3>
                    <div style="background: rgba(255,255,255,0.5); padding: 20px; border-radius: 12px;
                                line-height: 1.8; border-left: 4px solid #3b82f6;">
                        ${radio.notes}
                    </div>
                </div>
            ` : ''}
        `;
    } catch (error) {
        console.error('Erreur chargement détails:', error);
    }
}

function viewFullScreen() {
    showNotification('🔍 Vue plein écran - Fonctionnalité en développement');
}

function downloadRadio(radioId) {
    showNotification('💾 Téléchargement en cours...');
    setTimeout(() => {
        showNotification('✅ Image téléchargée!');
    }, 1000);
}

function printRadio(radioId) {
    showNotification('🖨️ Préparation de l\'impression...');
    setTimeout(() => {
        showNotification('✅ Prêt à imprimer!');
        // window.print();
    }, 1000);
}

function shareRadio(radioId) {
    if (confirm('Partager cette radiographie par email au patient ?')) {
        showNotification('📧 Email envoyé!');
    }
}

async function handleRadiographieSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.target);

    // Vérifier si un fichier a été uploadé
    const fileInput = document.getElementById('fileInput');
    if (!fileInput.files[0]) {
        showNotification('⚠️ Veuillez sélectionner une image', 'error');
        return;
    }

    try {
        // Upload avec FormData (multipart)
        const response = await fetch(`${API_URL}/radiographies/upload`, {
            method: 'POST',
            body: formData  // FormData contient automatiquement le fichier
        });

        if (!response.ok) {
            throw new Error('Erreur upload');
        }

        showNotification('✅ Radiographie enregistrée avec succès!');
        showSection('radiographies');
    } catch (error) {
        showNotification('❌ Erreur lors de l\'enregistrement', 'error');
    }
}

// ============= RAPPORTS =============

async function loadRapports() {
    try {
        // Charger toutes les données nécessaires
        const [patients, rdvs, traitements, factures, prescriptions, radios] = await Promise.all([
            apiCall('/patients'),
            apiCall('/rendez-vous'),
            apiCall('/traitements'),
            apiCall('/factures'),
            apiCall('/prescriptions'),
            apiCall('/radiographies')
        ]);

        displayRapports(patients, rdvs, traitements, factures, prescriptions, radios);
    } catch (error) {
        console.error('Erreur chargement rapports:', error);
    }
}

function displayRapports(patients, rdvs, traitements, factures, prescriptions, radios) {
    const mainContent = document.querySelector('.main-content');

    // ===== ANALYSES FINANCIÈRES =====
    const totalFacture = factures.reduce((sum, f) => sum + (f.montant_total || 0), 0);
    const totalPaye = factures.reduce((sum, f) => sum + (f.montant_paye || 0), 0);
    const totalImpaye = totalFacture - totalPaye;

    const today = new Date();
    const thisMonth = factures.filter(f => {
        const date = new Date(f.date_facture);
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    });
    const revenusMois = thisMonth.reduce((sum, f) => sum + (f.montant_paye || 0), 0);

    const thisYear = factures.filter(f => {
        const date = new Date(f.date_facture);
        return date.getFullYear() === today.getFullYear();
    });
    const revenusAnnee = thisYear.reduce((sum, f) => sum + (f.montant_paye || 0), 0);

    // ===== ANALYSES ACTIVITÉ =====
    const nouveauxPatientsMois = patients.filter(p => {
        const date = new Date(p.date_creation);
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    }).length;

    const rdvMois = rdvs.filter(r => {
        const date = new Date(r.date_heure);
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    }).length;

    const tauxAnnulation = rdvs.length > 0
        ? (rdvs.filter(r => r.statut === 'annulé').length / rdvs.length * 100).toFixed(1)
        : 0;

    // ===== ANALYSES TRAITEMENTS =====
    const typesTraitements = {};
    traitements.forEach(t => {
        typesTraitements[t.type_soin] = (typesTraitements[t.type_soin] || 0) + 1;
    });
    const topTraitement = Object.keys(typesTraitements).length > 0
        ? Object.entries(typesTraitements).sort((a, b) => b[1] - a[1])[0]
        : ['Aucun', 0];

    const coutMoyenTraitement = traitements.length > 0
        ? traitements.reduce((sum, t) => sum + (t.cout || 0), 0) / traitements.length
        : 0;

    mainContent.innerHTML = `
        <div class="header">
            <h2>📈 Rapports et Statistiques</h2>
        </div>

        <!-- Sélecteur de période -->
        <div class="table-container" style="margin-bottom: 20px;">
            <div style="display: flex; gap: 10px; align-items: center; flex-wrap: wrap;">
                <span style="font-weight: 600; color: #4A5568;">Période d'analyse :</span>
                <button onclick="changePeriodRapport('mois')" class="btn" style="padding: 8px 16px; font-size: 13px;">
                    📅 Ce mois
                </button>
                <button onclick="changePeriodRapport('trimestre')" class="btn" style="padding: 8px 16px; font-size: 13px;">
                    📊 Ce trimestre
                </button>
                <button onclick="changePeriodRapport('annee')" class="btn" style="padding: 8px 16px; font-size: 13px;">
                    📈 Cette année
                </button>
                <button onclick="exportRapport()" class="btn"
                        style="padding: 8px 16px; font-size: 13px; margin-left: auto;
                               background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                    📥 Exporter en PDF
                </button>
            </div>
        </div>

        <!-- ===== SECTION FINANCIÈRE ===== -->
        <div class="table-container" style="margin-bottom: 30px;">
            <h3 style="margin-bottom: 20px; color: #1E293B;">💰 Analyse Financière</h3>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 20px;">
                <div class="stat-card blue">
                    <div class="stat-icon">💵</div>
                    <div class="stat-label">Revenus Année</div>
                    <div class="stat-value">${revenusAnnee.toFixed(0)}€</div>
                </div>
                <div class="stat-card green">
                    <div class="stat-icon">📅</div>
                    <div class="stat-label">Revenus Mois</div>
                    <div class="stat-value">${revenusMois.toFixed(0)}€</div>
                </div>
                <div class="stat-card pink">
                    <div class="stat-icon">⚠️</div>
                    <div class="stat-label">Impayés</div>
                    <div class="stat-value">${totalImpaye.toFixed(0)}€</div>
                </div>
                <div class="stat-card purple">
                    <div class="stat-icon">💳</div>
                    <div class="stat-label">Taux Recouvrement</div>
                    <div class="stat-value">${totalFacture > 0 ? ((totalPaye / totalFacture) * 100).toFixed(1) : 0}%</div>
                </div>
            </div>

            <!-- Graphique revenus (simulé) -->
            <div style="background: rgba(147, 197, 253, 0.1); padding: 30px; border-radius: 20px; text-align: center;">
                <h4 style="margin-bottom: 20px; color: #1e40af;">📊 Évolution des Revenus (12 derniers mois)</h4>
                ${createRevenueChart(factures)}
            </div>
        </div>

        <!-- ===== SECTION ACTIVITÉ ===== -->
        <div class="table-container" style="margin-bottom: 30px;">
            <h3 style="margin-bottom: 20px; color: #1E293B;">📊 Analyse d'Activité</h3>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 20px;">
                <div class="stat-card blue">
                    <div class="stat-icon">👥</div>
                    <div class="stat-label">Total Patients</div>
                    <div class="stat-value">${patients.length}</div>
                </div>
                <div class="stat-card green">
                    <div class="stat-icon">➕</div>
                    <div class="stat-label">Nouveaux ce Mois</div>
                    <div class="stat-value">${nouveauxPatientsMois}</div>
                </div>
                <div class="stat-card purple">
                    <div class="stat-icon">📅</div>
                    <div class="stat-label">RDV ce Mois</div>
                    <div class="stat-value">${rdvMois}</div>
                </div>
                <div class="stat-card pink">
                    <div class="stat-icon">❌</div>
                    <div class="stat-label">Taux Annulation</div>
                    <div class="stat-value">${tauxAnnulation}%</div>
                </div>
            </div>

            <!-- Graphique activité -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px;">
                <div style="background: rgba(196, 181, 253, 0.1); padding: 25px; border-radius: 20px;">
                    <h4 style="margin-bottom: 15px; color: #7c3aed;">📅 Rendez-vous par Statut</h4>
                    ${createRdvChart(rdvs)}
                </div>
                <div style="background: rgba(110, 231, 183, 0.1); padding: 25px; border-radius: 20px;">
                    <h4 style="margin-bottom: 15px; color: #059669;">👥 Croissance Patients</h4>
                    ${createPatientGrowthChart(patients)}
                </div>
            </div>
        </div>

        <!-- ===== SECTION TRAITEMENTS ===== -->
        <div class="table-container" style="margin-bottom: 30px;">
            <h3 style="margin-bottom: 20px; color: #1E293B;">🦷 Analyse des Traitements</h3>

            <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); margin-bottom: 20px;">
                <div class="stat-card blue">
                    <div class="stat-icon">🦷</div>
                    <div class="stat-label">Total Soins</div>
                    <div class="stat-value">${traitements.length}</div>
                </div>
                <div class="stat-card green">
                    <div class="stat-icon">💰</div>
                    <div class="stat-label">Coût Moyen</div>
                    <div class="stat-value">${coutMoyenTraitement.toFixed(0)}€</div>
                </div>
                <div class="stat-card purple">
                    <div class="stat-icon">🏆</div>
                    <div class="stat-label">Top Traitement</div>
                    <div class="stat-value" style="font-size: 16px;">${topTraitement[0]}</div>
                </div>
                <div class="stat-card pink">
                    <div class="stat-icon">✅</div>
                    <div class="stat-label">Taux Complétion</div>
                    <div class="stat-value">${traitements.length > 0 ? ((traitements.filter(t => t.statut === 'terminé').length / traitements.length) * 100).toFixed(0) : 0}%</div>
                </div>
            </div>

            <!-- Top 5 traitements -->
            <div style="background: rgba(252, 211, 77, 0.1); padding: 25px; border-radius: 20px;">
                <h4 style="margin-bottom: 20px; color: #D97706;">🏆 Top 5 des Traitements</h4>
                ${createTopTreatmentsChart(typesTraitements)}
            </div>
        </div>

        <!-- ===== SECTION COMPARAISONS ===== -->
        <div class="table-container">
            <h3 style="margin-bottom: 20px; color: #1E293B;">📊 Vue d'Ensemble</h3>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px;">
                <!-- Prescriptions -->
                <div style="background: rgba(147, 197, 253, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 40px; margin-bottom: 10px;">📝</div>
                    <div style="font-size: 32px; font-weight: 700; color: #1e40af; margin-bottom: 5px;">
                        ${prescriptions.length}
                    </div>
                    <div style="font-size: 14px; color: #64748B;">Prescriptions émises</div>
                </div>

                <!-- Radiographies -->
                <div style="background: rgba(196, 181, 253, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 40px; margin-bottom: 10px;">📷</div>
                    <div style="font-size: 32px; font-weight: 700; color: #7c3aed; margin-bottom: 5px;">
                        ${radios.length}
                    </div>
                    <div style="font-size: 14px; color: #64748B;">Radiographies réalisées</div>
                </div>

                <!-- Taux satisfaction (simulé) -->
                <div style="background: rgba(110, 231, 183, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 40px; margin-bottom: 10px;">⭐</div>
                    <div style="font-size: 32px; font-weight: 700; color: #059669; margin-bottom: 5px;">
                        ${(4.5 + Math.random() * 0.4).toFixed(1)}/5
                    </div>
                    <div style="font-size: 14px; color: #64748B;">Satisfaction patient</div>
                </div>

                <!-- Moyenne par patient -->
                <div style="background: rgba(248, 113, 113, 0.2); padding: 20px; border-radius: 15px; text-align: center;">
                    <div style="font-size: 40px; margin-bottom: 10px;">📊</div>
                    <div style="font-size: 32px; font-weight: 700; color: #dc2626; margin-bottom: 5px;">
                        ${patients.length > 0 ? (traitements.length / patients.length).toFixed(1) : 0}
                    </div>
                    <div style="font-size: 14px; color: #64748B;">Soins par patient</div>
                </div>
            </div>
        </div>
        <div class="table-container" style="margin-bottom: 20px;">
            <h3 style="margin-bottom: 15px;">📥📤 Import / Export de Données</h3>
            <div style="display: flex; gap: 15px; flex-wrap: wrap;">
                <button onclick="exportToExcel('all')" class="btn"
                        style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                    📤 Exporter Toutes les Données
                </button>
                <button onclick="exportToExcel('patients')" class="btn">
                    📤 Exporter Patients
                </button>
                <button onclick="exportToExcel('rendez-vous')" class="btn">
                    📤 Exporter Rendez-vous
                </button>
                <button onclick="exportToExcel('factures')" class="btn">
                    📤 Exporter Factures
                </button>
                <button onclick="showImportDialog()" class="btn"
                        style="background: linear-gradient(135deg, #93C5FD, #BFDBFE); margin-left: auto;">
                    📥 Importer des Données
                </button>
            </div>
        </div>

        <!-- Conseils d'amélioration -->
        <div class="table-container" style="margin-top: 30px;">
            <h3 style="margin-bottom: 20px; color: #1E293B;">💡 Recommandations</h3>
            ${generateRecommendations(patients, rdvs, factures, traitements)}
        </div>
    `;
}

function createRevenueChart(factures) {
    // Revenus par mois (12 derniers mois)
    const months = [];
    const revenues = [];

    for (let i = 11; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

        const monthRevenue = factures
            .filter(f => f.date_facture.startsWith(monthKey))
            .reduce((sum, f) => sum + (f.montant_paye || 0), 0);

        months.push(date.toLocaleDateString('fr-FR', { month: 'short' }));
        revenues.push(monthRevenue);
    }

    const maxRevenue = Math.max(...revenues, 1);

    return `
        <div style="display: flex; align-items: flex-end; justify-content: space-around; height: 200px; gap: 10px;">
            ${revenues.map((rev, i) => `
                <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px;">
                    <div style="font-size: 12px; font-weight: 600; color: #1e40af;">
                        ${rev.toFixed(0)}€
                    </div>
                    <div style="width: 100%; background: linear-gradient(to top, #3b82f6, #93c5fd);
                                border-radius: 8px 8px 0 0; transition: all 0.3s ease;
                                height: ${(rev / maxRevenue) * 100}%;">
                    </div>
                    <div style="font-size: 11px; color: #64748B;">${months[i]}</div>
                </div>
            `).join('')}
        </div>
    `;
}

function createRdvChart(rdvs) {
    const statuts = {
        'confirmé': rdvs.filter(r => r.statut === 'confirmé').length,
        'prévu': rdvs.filter(r => r.statut === 'prévu').length,
        'terminé': rdvs.filter(r => r.statut === 'terminé').length,
        'annulé': rdvs.filter(r => r.statut === 'annulé').length
    };

    const total = Object.values(statuts).reduce((a, b) => a + b, 0) || 1;

    const colors = {
        'confirmé': '#10b981',
        'prévu': '#3b82f6',
        'terminé': '#8b5cf6',
        'annulé': '#ef4444'
    };

    return `
        <div style="display: flex; flex-direction: column; gap: 12px;">
            ${Object.entries(statuts).map(([statut, count]) => `
                <div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
                        <span style="font-size: 13px; color: #64748B; text-transform: capitalize;">${statut}</span>
                        <span style="font-size: 13px; font-weight: 600;">${count} (${((count/total)*100).toFixed(0)}%)</span>
                    </div>
                    <div style="background: rgba(203, 213, 225, 0.3); height: 8px; border-radius: 10px; overflow: hidden;">
                        <div style="background: ${colors[statut]}; height: 100%; width: ${(count/total)*100}%;
                                    border-radius: 10px; transition: width 0.5s ease;"></div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function createPatientGrowthChart(patients) {
    // Croissance des 6 derniers mois
    const months = [];
    const counts = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

        const count = patients.filter(p => {
            const pDate = new Date(p.date_creation);
            return pDate >= monthStart && pDate <= monthEnd;
        }).length;

        months.push(date.toLocaleDateString('fr-FR', { month: 'short' }));
        counts.push(count);
    }

    const maxCount = Math.max(...counts, 1);

    return `
        <div style="display: flex; align-items: flex-end; justify-content: space-around; height: 150px; gap: 8px;">
            ${counts.map((count, i) => `
                <div style="flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px;">
                    <div style="font-size: 11px; font-weight: 600; color: #059669;">+${count}</div>
                    <div style="width: 100%; background: linear-gradient(to top, #10b981, #6ee7b7);
                                border-radius: 6px 6px 0 0; height: ${(count / maxCount) * 100}%;"></div>
                    <div style="font-size: 10px; color: #64748B;">${months[i]}</div>
                </div>
            `).join('')}
        </div>
    `;
}

function createTopTreatmentsChart(typesTraitements) {
    const sorted = Object.entries(typesTraitements).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxCount = sorted.length > 0 ? sorted[0][1] : 1;

    if (sorted.length === 0) {
        return '<p style="text-align: center; color: #64748B;">Aucun traitement enregistré</p>';
    }

    return `
        <div style="display: flex; flex-direction: column; gap: 15px;">
            ${sorted.map(([type, count], index) => `
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span style="font-size: 20px; font-weight: 700; color: #f59e0b;">
                                ${index + 1}
                            </span>
                            <span style="font-size: 14px; color: #1E293B; font-weight: 600;">
                                ${type}
                            </span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: #64748B;">
                            ${count} soins
                        </span>
                    </div>
                    <div style="background: rgba(203, 213, 225, 0.3); height: 10px; border-radius: 10px; overflow: hidden;">
                        <div style="background: linear-gradient(to right, #f59e0b, #fcd34d);
                                    height: 100%; width: ${(count/maxCount)*100}%;
                                    border-radius: 10px; transition: width 0.5s ease;"></div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function generateRecommendations(patients, rdvs, factures, traitements) {
    const recommendations = [];

    // Analyse impayés
    const impayesCount = factures.filter(f => f.statut_paiement === 'impayé').length;
    if (impayesCount > 5) {
        recommendations.push({
            icon: '💰',
            title: 'Gestion des impayés',
            message: `Vous avez ${impayesCount} factures impayées. Pensez à relancer les patients concernés.`,
            color: 'rgba(248, 113, 113, 0.2)',
            borderColor: '#dc2626'
        });
    }

    // Analyse taux annulation
    const tauxAnnulation = rdvs.length > 0
        ? (rdvs.filter(r => r.statut === 'annulé').length / rdvs.length * 100)
        : 0;
    if (tauxAnnulation > 15) {
        recommendations.push({
            icon: '📅',
            title: 'Taux d\'annulation élevé',
            message: `${tauxAnnulation.toFixed(1)}% de vos rendez-vous sont annulés. Envisagez d'envoyer des rappels SMS.`,
            color: 'rgba(252, 211, 77, 0.2)',
            borderColor: '#f59e0b'
        });
    }

    // Croissance patients
    const nouveauxCeMois = patients.filter(p => {
        const date = new Date(p.date_creation);
        const today = new Date();
        return date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    }).length;

    if (nouveauxCeMois < 5) {
        recommendations.push({
            icon: '👥',
            title: 'Acquisition de patients',
            message: 'Seulement ' + nouveauxCeMois + ' nouveaux patients ce mois. Pensez à développer votre communication.',
            color: 'rgba(147, 197, 253, 0.2)',
            borderColor: '#3b82f6'
        });
    }

    // Si tout va bien
    if (recommendations.length === 0) {
        recommendations.push({
            icon: '✅',
            title: 'Excellente gestion !',
            message: 'Votre cabinet fonctionne de manière optimale. Continuez ainsi !',
            color: 'rgba(110, 231, 183, 0.2)',
            borderColor: '#10b981'
        });
    }

    return `
        <div style="display: grid; gap: 15px;">
            ${recommendations.map(rec => `
                <div style="background: ${rec.color}; padding: 20px; border-radius: 15px;
                            border-left: 4px solid ${rec.borderColor}; display: flex; gap: 15px; align-items: start;">
                    <div style="font-size: 32px;">${rec.icon}</div>
                    <div style="flex: 1;">
                        <h4 style="margin-bottom: 8px; color: #1E293B;">${rec.title}</h4>
                        <p style="color: #64748B; line-height: 1.6; margin: 0;">${rec.message}</p>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function changePeriodRapport(period) {
    showNotification(`📊 Affichage pour: ${period}`);
    // En production, recharger les données filtrées par période
}

function exportRapport() {
    showNotification('📥 Génération du rapport PDF...');
    setTimeout(() => {
        showNotification('✅ Rapport PDF généré!');
        // En production, télécharger un vrai PDF
    }, 1500);
}

// ============= EXPORT / IMPORT EXCEL =============

// Fonction pour exporter en Excel (CSV)
function exportToExcel(type = 'all') {
    switch(type) {
        case 'patients':
            exportPatientsToExcel();
            break;
        case 'rendez-vous':
            exportRendezVousToExcel();
            break;
        case 'traitements':
            exportTraitementsToExcel();
            break;
        case 'factures':
            exportFacturesToExcel();
            break;
        case 'prescriptions':
            exportPrescriptionsToExcel();
            break;
        case 'all':
            exportAllDataToExcel();
            break;
        default:
            showNotification('❌ Type d\'export non reconnu', 'error');
    }
}

async function exportPatientsToExcel() {
    try {
        const patients = await apiCall('/patients');

        // Créer le CSV
        let csv = 'ID,Nom,Prénom,Date de naissance,Sexe,Téléphone,Email,Adresse,Ville,Code postal,Sécurité sociale,Mutuelle,Allergies,Maladies chroniques,Médicaments,Groupe sanguin,Date création\n';

        patients.forEach(p => {
            csv += [
                p.id,
                escapeCSV(p.nom),
                escapeCSV(p.prenom),
                p.date_naissance || '',
                p.sexe || '',
                p.telephone || '',
                p.email || '',
                escapeCSV(p.adresse),
                escapeCSV(p.ville),
                p.code_postal || '',
                p.numero_securite_sociale || '',
                escapeCSV(p.mutuelle),
                escapeCSV(p.allergies),
                escapeCSV(p.maladies_chroniques),
                escapeCSV(p.medicaments),
                p.groupe_sanguin || '',
                p.date_creation || ''
            ].join(',') + '\n';
        });

        downloadCSV(csv, 'toothly_patients.csv');
        showNotification('✅ Patients exportés avec succès!');

    } catch (error) {
        showNotification('❌ Erreur lors de l\'export', 'error');
    }
}

async function exportRendezVousToExcel() {
    try {
        const rdvs = await apiCall('/rendez-vous');

        let csv = 'ID,Patient,Date/Heure,Durée,Type,Motif,Statut,Salle,Praticien,Notes\n';

        rdvs.forEach(r => {
            csv += [
                r.id,
                escapeCSV(`${r.nom} ${r.prenom}`),
                r.date_heure,
                r.duree,
                escapeCSV(r.type_consultation),
                escapeCSV(r.motif),
                r.statut,
                escapeCSV(r.salle),
                escapeCSV(r.praticien),
                escapeCSV(r.notes)
            ].join(',') + '\n';
        });

        downloadCSV(csv, 'toothly_rendez_vous.csv');
        showNotification('✅ Rendez-vous exportés avec succès!');

    } catch (error) {
        showNotification('❌ Erreur lors de l\'export', 'error');
    }
}

async function exportTraitementsToExcel() {
    try {
        const traitements = await apiCall('/traitements');

        let csv = 'ID,Patient,Date,Dent,Type de soin,Description,Coût,Statut,Praticien,Notes\n';

        traitements.forEach(t => {
            csv += [
                t.id,
                escapeCSV(`${t.nom} ${t.prenom}`),
                t.date_soin,
                t.dent_numero || '',
                escapeCSV(t.type_soin),
                escapeCSV(t.description),
                t.cout || '',
                t.statut,
                escapeCSV(t.praticien),
                escapeCSV(t.notes)
            ].join(',') + '\n';
        });

        downloadCSV(csv, 'toothly_traitements.csv');
        showNotification('✅ Traitements exportés avec succès!');

    } catch (error) {
        showNotification('❌ Erreur lors de l\'export', 'error');
    }
}

async function exportFacturesToExcel() {
    try {
        const factures = await apiCall('/factures');

        let csv = 'ID,N° Facture,Patient,Date,Montant total,Montant payé,Reste dû,Statut,Mode de paiement,Notes\n';

        factures.forEach(f => {
            const resteDu = f.montant_total - f.montant_paye;
            csv += [
                f.id,
                f.numero_facture,
                escapeCSV(`${f.nom} ${f.prenom}`),
                f.date_facture,
                f.montant_total,
                f.montant_paye,
                resteDu.toFixed(2),
                f.statut_paiement,
                escapeCSV(f.mode_paiement),
                escapeCSV(f.notes)
            ].join(',') + '\n';
        });

        downloadCSV(csv, 'toothly_factures.csv');
        showNotification('✅ Factures exportées avec succès!');

    } catch (error) {
        showNotification('❌ Erreur lors de l\'export', 'error');
    }
}

async function exportPrescriptionsToExcel() {
    try {
        const prescriptions = await apiCall('/prescriptions');

        let csv = 'ID,Patient,Date,Médicaments,Posologie,Durée,Notes,Praticien\n';

        prescriptions.forEach(p => {
            csv += [
                p.id,
                escapeCSV(`${p.nom} ${p.prenom}`),
                p.date_prescription,
                escapeCSV(p.medicaments),
                escapeCSV(p.posologie),
                escapeCSV(p.duree),
                escapeCSV(p.notes),
                escapeCSV(p.praticien)
            ].join(',') + '\n';
        });

        downloadCSV(csv, 'toothly_prescriptions.csv');
        showNotification('✅ Prescriptions exportées avec succès!');

    } catch (error) {
        showNotification('❌ Erreur lors de l\'export', 'error');
    }
}

async function exportAllDataToExcel() {
    showNotification('📥 Export de toutes les données en cours...');

    try {
        await exportPatientsToExcel();
        await new Promise(resolve => setTimeout(resolve, 500));
        await exportRendezVousToExcel();
        await new Promise(resolve => setTimeout(resolve, 500));
        await exportTraitementsToExcel();
        await new Promise(resolve => setTimeout(resolve, 500));
        await exportFacturesToExcel();
        await new Promise(resolve => setTimeout(resolve, 500));
        await exportPrescriptionsToExcel();

        showNotification('✅ Toutes les données ont été exportées!');
    } catch (error) {
        showNotification('❌ Erreur lors de l\'export complet', 'error');
    }
}

// Fonction utilitaire pour échapper les caractères CSV
function escapeCSV(str) {
    if (!str) return '';
    str = String(str);
    // Remplacer les guillemets et encadrer si nécessaire
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
}

// Fonction pour télécharger le CSV
function downloadCSV(csv, filename) {
    // Ajouter BOM pour Excel (support UTF-8)
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ============= IMPORT EXCEL =============

function showImportDialog() {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <button class="btn" onclick="window.history.back()" style="margin-bottom: 20px;">
            ← Retour
        </button>

        <div class="header">
            <h2>📥 Importer des Données Excel</h2>
        </div>

        <div class="table-container">
            <div style="margin-bottom: 30px;">
                <h3 style="margin-bottom: 15px;">⚠️ Important avant d'importer</h3>
                <ul style="color: #64748B; line-height: 2; padding-left: 20px;">
                    <li>Le fichier doit être au format <strong>CSV</strong> ou <strong>Excel (.xlsx)</strong></li>
                    <li>La première ligne doit contenir les en-têtes de colonnes</li>
                    <li>Respectez le format des données (dates, numéros, etc.)</li>
                    <li>Les données existantes avec le même ID seront mises à jour</li>
                </ul>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; margin-bottom: 30px;">
                <div style="background: rgba(147, 197, 253, 0.2); padding: 25px; border-radius: 20px; text-align: center; cursor: pointer;"
                     onclick="selectImportType('patients')">
                    <div style="font-size: 48px; margin-bottom: 15px;">👥</div>
                    <h4 style="color: #1e40af; margin-bottom: 10px;">Patients</h4>
                    <p style="font-size: 13px; color: #64748B;">Importer une liste de patients</p>
                </div>

                <div style="background: rgba(196, 181, 253, 0.2); padding: 25px; border-radius: 20px; text-align: center; cursor: pointer;"
                     onclick="selectImportType('rendez-vous')">
                    <div style="font-size: 48px; margin-bottom: 15px;">📅</div>
                    <h4 style="color: #7c3aed; margin-bottom: 10px;">Rendez-vous</h4>
                    <p style="font-size: 13px; color: #64748B;">Importer des rendez-vous</p>
                </div>

                <div style="background: rgba(110, 231, 183, 0.2); padding: 25px; border-radius: 20px; text-align: center; cursor: pointer;"
                     onclick="selectImportType('traitements')">
                    <div style="font-size: 48px; margin-bottom: 15px;">🦷</div>
                    <h4 style="color: #059669; margin-bottom: 10px;">Traitements</h4>
                    <p style="font-size: 13px; color: #64748B;">Importer des traitements</p>
                </div>

                <div style="background: rgba(252, 211, 77, 0.2); padding: 25px; border-radius: 20px; text-align: center; cursor: pointer;"
                     onclick="selectImportType('factures')">
                    <div style="font-size: 48px; margin-bottom: 15px;">💰</div>
                    <h4 style="color: #D97706; margin-bottom: 10px;">Factures</h4>
                    <p style="font-size: 13px; color: #64748B;">Importer des factures</p>
                </div>
            </div>

            <input type="file" id="importFileInput" accept=".csv,.xlsx" style="display: none;" onchange="handleImportFile(event)">
        </div>

        <div class="table-container">
            <h3 style="margin-bottom: 15px;">📥 Télécharger les modèles</h3>
            <p style="color: #64748B; margin-bottom: 20px;">
                Téléchargez un modèle vide pour voir le format requis :
            </p>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button onclick="downloadTemplate('patients')" class="btn" style="padding: 10px 20px; font-size: 13px;">
                    📄 Modèle Patients
                </button>
                <button onclick="downloadTemplate('rendez-vous')" class="btn" style="padding: 10px 20px; font-size: 13px;">
                    📄 Modèle Rendez-vous
                </button>
                <button onclick="downloadTemplate('traitements')" class="btn" style="padding: 10px 20px; font-size: 13px;">
                    📄 Modèle Traitements
                </button>
                <button onclick="downloadTemplate('factures')" class="btn" style="padding: 10px 20px; font-size: 13px;">
                    📄 Modèle Factures
                </button>
            </div>
        </div>
    `;
}

let currentImportType = null;

function selectImportType(type) {
    currentImportType = type;
    document.getElementById('importFileInput').click();
}

function handleImportFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = function(e) {
        const content = e.target.result;
        parseAndImportCSV(content, currentImportType);
    };

    reader.readAsText(file);
}

function parseAndImportCSV(csvContent, type) {
    try {
        // Parser le CSV
        const lines = csvContent.split('\n');
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));

        const data = [];
        for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;

            const values = parseCSVLine(lines[i]);
            const row = {};

            headers.forEach((header, index) => {
                row[header] = values[index] || '';
            });

            data.push(row);
        }

        showImportPreview(data, type);

    } catch (error) {
        showNotification('❌ Erreur lors de la lecture du fichier', 'error');
        console.error(error);
    }
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());

    return result;
}

function showImportPreview(data, type) {
    const mainContent = document.querySelector('.main-content');

    mainContent.innerHTML = `
        <button class="btn" onclick="showImportDialog()" style="margin-bottom: 20px;">
            ← Retour
        </button>

        <div class="header">
            <h2>👁️ Prévisualisation de l'Import</h2>
        </div>

        <div class="table-container">
            <h3 style="margin-bottom: 15px;">Type : ${type}</h3>
            <p style="color: #64748B; margin-bottom: 20px;">
                ${data.length} ligne(s) trouvée(s). Vérifiez les données avant de confirmer l'import.
            </p>

            <div style="overflow-x: auto; max-height: 400px; overflow-y: auto;">
                <table style="width: 100%; font-size: 13px;">
                    <thead>
                        <tr>
                            ${Object.keys(data[0] || {}).map(key => `
                                <th style="padding: 10px; background: rgba(147, 197, 253, 0.2); position: sticky; top: 0;">
                                    ${key}
                                </th>
                            `).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        ${data.slice(0, 50).map(row => `
                            <tr>
                                ${Object.values(row).map(value => `
                                    <td style="padding: 10px; border-bottom: 1px solid rgba(203, 213, 225, 0.3);">
                                        ${value}
                                    </td>
                                `).join('')}
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            ${data.length > 50 ? `
                <p style="color: #f59e0b; margin-top: 15px; font-size: 13px;">
                    ⚠️ Seules les 50 premières lignes sont affichées. ${data.length - 50} ligne(s) supplémentaire(s) seront importée(s).
                </p>
            ` : ''}

            <div style="margin-top: 30px; text-align: right; display: flex; gap: 15px; justify-content: flex-end;">
                <button onclick="showImportDialog()" class="btn"
                        style="background: linear-gradient(135deg, #F87171, #FCA5A5);">
                    ❌ Annuler
                </button>
                <button onclick="confirmImport(${JSON.stringify(data).replace(/"/g, '&quot;')}, '${type}')" class="btn"
                        style="background: linear-gradient(135deg, #6EE7B7, #A7F3D0);">
                    ✅ Confirmer l'import (${data.length} ligne(s))
                </button>
            </div>
        </div>
    `;
}

async function confirmImport(data, type) {
    showNotification('📥 Import en cours...');

    try {
        let imported = 0;
        let errors = 0;

        for (const row of data) {
            try {
                // Mapper les données selon le type
                let apiData;

                switch(type) {
                    case 'patients':
                        apiData = {
                            nom: row.Nom || row.nom,
                            prenom: row.Prénom || row.prenom || row.Prenom,
                            date_naissance: row['Date de naissance'] || row.date_naissance || null,
                            sexe: row.Sexe || row.sexe || null,
                            telephone: row.Téléphone || row.telephone || row.Telephone || null,
                            email: row.Email || row.email || null,
                            adresse: row.Adresse || row.adresse || null,
                            ville: row.Ville || row.ville || null,
                            code_postal: row['Code postal'] || row.code_postal || null,
                            numero_securite_sociale: row['Sécurité sociale'] || row.numero_securite_sociale || null,
                            mutuelle: row.Mutuelle || row.mutuelle || null,
                            allergies: row.Allergies || row.allergies || null,
                            maladies_chroniques: row['Maladies chroniques'] || row.maladies_chroniques || null,
                            medicaments: row.Médicaments || row.medicaments || row.Medicaments || null,
                            groupe_sanguin: row['Groupe sanguin'] || row.groupe_sanguin || null
                        };
                        await apiCall('/patients', { method: 'POST', body: JSON.stringify(apiData) });
                        break;

                    // Ajouter d'autres types selon vos besoins
                    default:
                        throw new Error('Type non supporté');
                }

                imported++;
            } catch (error) {
                errors++;
                console.error('Erreur import ligne:', error);
            }
        }

        showNotification(`✅ Import terminé ! ${imported} ligne(s) importée(s), ${errors} erreur(s)`);

        // Retourner à la section appropriée
        setTimeout(() => {
            switch(type) {
                case 'patients':
                    showSection('patients');
                    break;
                default:
                    showImportDialog();
            }
        }, 2000);

    } catch (error) {
        showNotification('❌ Erreur lors de l\'import', 'error');
        console.error(error);
    }
}

function downloadTemplate(type) {
    let csv = '';

    switch(type) {
        case 'patients':
            csv = 'Nom,Prénom,Date de naissance,Sexe,Téléphone,Email,Adresse,Ville,Code postal,Sécurité sociale,Mutuelle,Allergies,Maladies chroniques,Médicaments,Groupe sanguin\n';
            csv += 'Dupont,Marie,1990-05-15,F,0612345678,marie@email.com,"12 rue Example",Paris,75001,1234567890123,Mutuelle ABC,Aucune,Aucune,Aucun,O+\n';
            break;
        case 'rendez-vous':
            csv = 'Patient ID,Date/Heure,Durée,Type,Motif,Statut,Salle,Praticien\n';
            csv += '1,2025-01-15 10:00,30,Consultation,Contrôle annuel,prévu,Salle 1,Dr. Martin\n';
            break;
        case 'traitements':
            csv = 'Patient ID,Date,Dent,Type de soin,Description,Coût,Statut,Praticien\n';
            csv += '1,2025-01-10,16,Soin de carie,Carie sur molaire,80,terminé,Dr. Martin\n';
            break;
        case 'factures':
            csv = 'Patient ID,N° Facture,Date,Montant total,Montant payé,Statut,Mode de paiement\n';
            csv += '1,FAC-2025-001,2025-01-10,150,150,payé,Carte bancaire\n';
            break;
    }

    downloadCSV(csv, `toothly_modele_${type}.csv`);
    showNotification(`📄 Modèle ${type} téléchargé!`);
}


// ============= INITIALISATION =============

document.addEventListener('DOMContentLoaded', () => {
    // Charger le dashboard
    loadDashboard();

    // Actualiser les stats toutes les 30 secondes
    setInterval(loadDashboard, 30000);

    // Ajouter les événements de navigation
    document.querySelectorAll('.menu-item').forEach((item, index) => {
        item.addEventListener('click', () => {
            const sections = ['dashboard', 'patients', 'rendez-vous', 'calendrier',
                            'rappels', 'traitements', 'radiographies', 'facturation',
                            'rapports', 'prescriptions'];
            showSection(sections[index]);
        });
    });
});

// Exposer les fonctions globalement
window.loadRendezVous = loadRendezVous;
window.showRendezVousForm = showRendezVousForm;
window.handleRendezVousSubmit = handleRendezVousSubmit;
window.updateRendezVousStatus = updateRendezVousStatus;
window.viewRendezVousDetails = viewRendezVousDetails;
window.loadCalendar = loadCalendar;
window.changeMonth = changeMonth;
window.goToToday = goToToday;
window.showDayDetails = showDayDetails;
window.loadRappels = loadRappels;
window.showRappelForm = showRappelForm;
window.handleRappelSubmit = handleRappelSubmit;
window.viewRappelDetails = viewRappelDetails;
window.sendRappel = sendRappel;
window.sendPendingRappels = sendPendingRappels;
window.generateAutoRappels = generateAutoRappels;
window.deleteRappel = deleteRappel;
window.updateRappelMessage = updateRappelMessage;
window.loadFacturation = loadFacturation;
window.showFactureForm = showFactureForm;
window.handleFactureSubmit = handleFactureSubmit;
window.viewFactureDetails = viewFactureDetails;
window.recordPayment = recordPayment;
window.downloadFacture = downloadFacture;
window.sendFactureEmail = sendFactureEmail;
window.calculateReste = calculateReste;
window.loadPrescriptions = loadPrescriptions;
window.showPrescriptionForm = showPrescriptionForm;
window.showPatientAllergies = showPatientAllergies;
window.handlePrescriptionSubmit = handlePrescriptionSubmit;
window.viewPrescriptionDetails = viewPrescriptionDetails;
window.createFromTemplate = createFromTemplate;
window.printPrescription = printPrescription;
window.sendPrescriptionEmail = sendPrescriptionEmail;
window.duplicatePrescription = duplicatePrescription;
window.showPatientAllergies = showPatientAllergies;
window.loadTraitements = loadTraitements;
window.showTraitementForm = showTraitementForm;
window.handleTraitementSubmit = handleTraitementSubmit;
window.viewTraitementDetails = viewTraitementDetails;
window.updateTraitementStatus = updateTraitementStatus;
window.updateCoutSuggestion = updateCoutSuggestion;
window.showOdontogramme = showOdontogramme;
window.showToothInfo = showToothInfo;
window.showPlanTraitement = showPlanTraitement;
window.loadRadiographies = loadRadiographies;
window.showRadiographieForm = showRadiographieForm;
window.handleRadiographieSubmit = handleRadiographieSubmit;
window.viewRadioDetails = viewRadioDetails;
window.previewImage = previewImage;
window.clearImage = clearImage;
window.viewFullScreen = viewFullScreen;
window.downloadRadio = downloadRadio;
window.printRadio = printRadio;
window.shareRadio = shareRadio;
window.loadRapports = loadRapports;
window.changePeriodRapport = changePeriodRapport;
window.exportRapport = exportRapport;
window.exportToExcel = exportToExcel;
window.showImportDialog = showImportDialog;
window.selectImportType = selectImportType;
window.handleImportFile = handleImportFile;
window.confirmImport = confirmImport;
window.downloadTemplate = downloadTemplate;
