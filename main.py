"""
Toothly - Backend FastAPI
Application de gestion de cabinet dentaire
"""
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.staticfiles import StaticFiles
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional, List
from datetime import datetime
import os
import shutil

from database import get_db, init_database
from models import (
    PatientBase, Patient,
    RendezVousBase, RendezVous,
    TraitementBase, Traitement,
    FactureBase, Facture,
    PrescriptionBase, Prescription,
    RadiographieBase, Radiographie,
    RappelBase, Rappel
)

# Initialisation FastAPI
app = FastAPI(
    title="Toothly API",
    description="API de gestion de cabinet dentaire",
    version="1.0.0"
)

# CORS pour permettre les requêtes frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration uploads (pour les radiographies)
UPLOAD_DIR = "uploads/radiographies"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# Initialisation FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# CORS pour permettre les requêtes frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============= GESTION BASE DE DONNÉES =============

@app.on_event("startup")
async def startup_event():
    init_database()
    # Créer le dossier static s'il n'existe pas
    os.makedirs("frontend/static/js", exist_ok=True)
    os.makedirs("frontend/static/css", exist_ok=True)
    print("✅ Base de données initialisée")
    print("📁 Dossiers static créés")

# Servir les fichiers statiques
app.mount("/static", StaticFiles(directory="frontend/static"), name="static")

# ============= ROUTES API =============

@app.get("/", response_class=HTMLResponse)
async def root():
    """Page d'accueil - Retourne l'interface web"""
    try:
        with open("frontend/index.html", "r", encoding="utf-8") as f:
            return f.read()
    except FileNotFoundError:
        return "<h1>Toothly API</h1><p>Documentation: <a href='/docs'>/docs</a></p>"

# ===== PATIENTS =====

@app.get("/api/patients", response_model=List[Patient])
async def get_patients(search: Optional[str] = None):
    """Récupérer tous les patients ou rechercher"""
    with get_db() as conn:
        cursor = conn.cursor()
        if search:
            cursor.execute('''
                SELECT * FROM patients 
                WHERE nom LIKE ? OR prenom LIKE ? OR telephone LIKE ?
                ORDER BY nom, prenom
            ''', (f'%{search}%', f'%{search}%', f'%{search}%'))
        else:
            cursor.execute('SELECT * FROM patients ORDER BY nom, prenom')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@app.get("/api/patients/{patient_id}", response_model=Patient)
async def get_patient(patient_id: int):
    """Récupérer un patient par ID"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT * FROM patients WHERE id = ?', (patient_id,))
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Patient non trouvé")
        return dict(row)

@app.post("/api/patients", response_model=Patient)
async def create_patient(patient: PatientBase):
    """Créer un nouveau patient"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO patients (nom, prenom, date_naissance, sexe, telephone, email, 
                                adresse, ville, code_postal, numero_securite_sociale,
                                mutuelle, numero_mutuelle, allergies, maladies_chroniques,
                                medicaments, groupe_sanguin, notes_medicales)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            patient.nom, patient.prenom, patient.date_naissance, patient.sexe,
            patient.telephone, patient.email, patient.adresse, patient.ville,
            patient.code_postal, patient.numero_securite_sociale, patient.mutuelle,
            patient.numero_mutuelle, patient.allergies, patient.maladies_chroniques,
            patient.medicaments, patient.groupe_sanguin, patient.notes_medicales
        ))
        conn.commit()

        patient_id = cursor.lastrowid
        cursor.execute('SELECT * FROM patients WHERE id = ?', (patient_id,))
        return dict(cursor.fetchone())

@app.put("/api/patients/{patient_id}", response_model=Patient)
async def update_patient(patient_id: int, patient: PatientBase):
    """Mettre à jour un patient"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE patients SET 
                nom=?, prenom=?, date_naissance=?, sexe=?, telephone=?, email=?,
                adresse=?, ville=?, code_postal=?, numero_securite_sociale=?,
                mutuelle=?, numero_mutuelle=?, allergies=?, maladies_chroniques=?,
                medicaments=?, groupe_sanguin=?, notes_medicales=?
            WHERE id=?
        ''', (
            patient.nom, patient.prenom, patient.date_naissance, patient.sexe,
            patient.telephone, patient.email, patient.adresse, patient.ville,
            patient.code_postal, patient.numero_securite_sociale, patient.mutuelle,
            patient.numero_mutuelle, patient.allergies, patient.maladies_chroniques,
            patient.medicaments, patient.groupe_sanguin, patient.notes_medicales,
            patient_id
        ))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Patient non trouvé")

        cursor.execute('SELECT * FROM patients WHERE id = ?', (patient_id,))
        return dict(cursor.fetchone())

@app.delete("/api/patients/{patient_id}")
async def delete_patient(patient_id: int):
    """Supprimer un patient (RGPD)"""
    with get_db() as conn:
        cursor = conn.cursor()

        # Supprimer toutes les données liées
        cursor.execute('DELETE FROM rendez_vous WHERE patient_id = ?', (patient_id,))
        cursor.execute('DELETE FROM traitements WHERE patient_id = ?', (patient_id,))
        cursor.execute('DELETE FROM radiographies WHERE patient_id = ?', (patient_id,))
        cursor.execute('DELETE FROM prescriptions WHERE patient_id = ?', (patient_id,))
        cursor.execute('DELETE FROM factures WHERE patient_id = ?', (patient_id,))
        cursor.execute('DELETE FROM rappels WHERE patient_id = ?', (patient_id,))
        cursor.execute('DELETE FROM patients WHERE id = ?', (patient_id,))

        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Patient non trouvé")

        return {"message": "Patient supprimé avec succès"}

# ===== RENDEZ-VOUS =====

@app.get("/api/rendez-vous", response_model=List[dict])
async def get_rendez_vous(patient_id: Optional[int] = None):
    """Récupérer tous les rendez-vous"""
    with get_db() as conn:
        cursor = conn.cursor()
        if patient_id:
            cursor.execute('''
                SELECT r.*, p.nom, p.prenom 
                FROM rendez_vous r
                JOIN patients p ON r.patient_id = p.id
                WHERE r.patient_id = ?
                ORDER BY r.date_heure DESC
            ''', (patient_id,))
        else:
            cursor.execute('''
                SELECT r.*, p.nom, p.prenom 
                FROM rendez_vous r
                JOIN patients p ON r.patient_id = p.id
                ORDER BY r.date_heure DESC
            ''')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@app.post("/api/rendez-vous", response_model=RendezVous)
async def create_rendez_vous(rdv: RendezVousBase):
    """Créer un nouveau rendez-vous"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO rendez_vous (patient_id, date_heure, duree, type_consultation,
                                    motif, statut, salle, praticien, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            rdv.patient_id, rdv.date_heure, rdv.duree, rdv.type_consultation,
            rdv.motif, rdv.statut, rdv.salle, rdv.praticien, rdv.notes
        ))
        conn.commit()

        rdv_id = cursor.lastrowid
        cursor.execute('SELECT * FROM rendez_vous WHERE id = ?', (rdv_id,))
        return dict(cursor.fetchone())

@app.put("/api/rendez-vous/{rdv_id}", response_model=RendezVous)
async def update_rendez_vous(rdv_id: int, rdv: RendezVousBase):
    """Mettre à jour un rendez-vous"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE rendez_vous SET 
                patient_id=?, date_heure=?, duree=?, type_consultation=?,
                motif=?, statut=?, salle=?, praticien=?, notes=?
            WHERE id=?
        ''', (
            rdv.patient_id, rdv.date_heure, rdv.duree, rdv.type_consultation,
            rdv.motif, rdv.statut, rdv.salle, rdv.praticien, rdv.notes,
            rdv_id
        ))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Rendez-vous non trouvé")

        cursor.execute('SELECT * FROM rendez_vous WHERE id = ?', (rdv_id,))
        return dict(cursor.fetchone())

@app.delete("/api/rendez-vous/{rdv_id}")
async def delete_rendez_vous(rdv_id: int):
    """Supprimer un rendez-vous"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM rendez_vous WHERE id = ?', (rdv_id,))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Rendez-vous non trouvé")

        return {"message": "Rendez-vous supprimé avec succès"}

# ===== TRAITEMENTS =====

@app.get("/api/traitements", response_model=List[dict])
async def get_traitements(patient_id: Optional[int] = None):
    """Récupérer tous les traitements"""
    with get_db() as conn:
        cursor = conn.cursor()
        if patient_id:
            cursor.execute('''
                SELECT t.*, p.nom, p.prenom 
                FROM traitements t
                JOIN patients p ON t.patient_id = p.id
                WHERE t.patient_id = ?
                ORDER BY t.date_soin DESC
            ''', (patient_id,))
        else:
            cursor.execute('''
                SELECT t.*, p.nom, p.prenom 
                FROM traitements t
                JOIN patients p ON t.patient_id = p.id
                ORDER BY t.date_soin DESC
            ''')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@app.post("/api/traitements", response_model=Traitement)
async def create_traitement(traitement: TraitementBase):
    """Créer un nouveau traitement"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO traitements (patient_id, date_soin, dent_numero, type_soin,
                                    description, cout, statut, praticien, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            traitement.patient_id, traitement.date_soin, traitement.dent_numero,
            traitement.type_soin, traitement.description, traitement.cout,
            traitement.statut, traitement.praticien, traitement.notes
        ))
        conn.commit()

        traitement_id = cursor.lastrowid
        cursor.execute('SELECT * FROM traitements WHERE id = ?', (traitement_id,))
        return dict(cursor.fetchone())

# ===== FACTURES =====

@app.get("/api/factures", response_model=List[dict])
async def get_factures(statut: Optional[str] = None):
    """Récupérer toutes les factures"""
    with get_db() as conn:
        cursor = conn.cursor()
        if statut:
            cursor.execute('''
                SELECT f.*, p.nom, p.prenom 
                FROM factures f
                JOIN patients p ON f.patient_id = p.id
                WHERE f.statut_paiement = ?
                ORDER BY f.date_facture DESC
            ''', (statut,))
        else:
            cursor.execute('''
                SELECT f.*, p.nom, p.prenom 
                FROM factures f
                JOIN patients p ON f.patient_id = p.id
                ORDER BY f.date_facture DESC
            ''')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]

@app.post("/api/factures", response_model=Facture)
async def create_facture(facture: FactureBase):
    """Créer une nouvelle facture"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO factures (patient_id, numero_facture, date_facture, montant_total,
                                montant_paye, statut_paiement, mode_paiement, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            facture.patient_id, facture.numero_facture, facture.date_facture,
            facture.montant_total, facture.montant_paye, facture.statut_paiement,
            facture.mode_paiement, facture.notes
        ))
        conn.commit()

        facture_id = cursor.lastrowid
        cursor.execute('SELECT * FROM factures WHERE id = ?', (facture_id,))
        return dict(cursor.fetchone())


@app.put("/api/factures/{facture_id}", response_model=Facture)
async def update_facture(facture_id: int, facture: FactureBase):
    """Mettre à jour une facture (notamment pour les paiements)"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            UPDATE factures SET 
                montant_paye=?, statut_paiement=?, mode_paiement=?
            WHERE id=?
        ''', (
            facture.montant_paye,
            facture.statut_paiement,
            facture.mode_paiement,
            facture_id
        ))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Facture non trouvée")

        cursor.execute('SELECT * FROM factures WHERE id = ?', (facture_id,))
        return dict(cursor.fetchone())

# ===== RAPPELS =====

@app.get("/api/rappels", response_model=List[dict])
async def get_rappels(statut: Optional[str] = None):
    """Récupérer tous les rappels"""
    with get_db() as conn:
        cursor = conn.cursor()
        if statut:
            cursor.execute('''
                SELECT r.*, p.nom, p.prenom 
                FROM rappels r
                JOIN patients p ON r.patient_id = p.id
                WHERE r.statut = ?
                ORDER BY r.date_rappel
            ''', (statut,))
        else:
            cursor.execute('''
                SELECT r.*, p.nom, p.prenom 
                FROM rappels r
                JOIN patients p ON r.patient_id = p.id
                ORDER BY r.date_rappel
            ''')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]


@app.post("/api/rappels", response_model=Rappel)
async def create_rappel(rappel: RappelBase):
    """Créer un nouveau rappel"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO rappels (patient_id, date_rappel, type_rappel, message, statut)
            VALUES (?, ?, ?, ?, ?)
        ''', (
            rappel.patient_id, rappel.date_rappel, rappel.type_rappel,
            rappel.message, rappel.statut
        ))
        conn.commit()

        rappel_id = cursor.lastrowid
        cursor.execute('SELECT * FROM rappels WHERE id = ?', (rappel_id,))
        return dict(cursor.fetchone())


@app.delete("/api/rappels/{rappel_id}")
async def delete_rappel(rappel_id: int):
    """Supprimer un rappel"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM rappels WHERE id = ?', (rappel_id,))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Rappel non trouvé")

        return {"message": "Rappel supprimé avec succès"}


# ===== PRESCRIPTIONS =====

@app.get("/api/prescriptions", response_model=List[dict])
async def get_prescriptions(patient_id: Optional[int] = None):
    """Récupérer toutes les prescriptions"""
    with get_db() as conn:
        cursor = conn.cursor()
        if patient_id:
            cursor.execute('''
                SELECT pr.*, p.nom, p.prenom 
                FROM prescriptions pr
                JOIN patients p ON pr.patient_id = p.id
                WHERE pr.patient_id = ?
                ORDER BY pr.date_prescription DESC
            ''', (patient_id,))
        else:
            cursor.execute('''
                SELECT pr.*, p.nom, p.prenom 
                FROM prescriptions pr
                JOIN patients p ON pr.patient_id = p.id
                ORDER BY pr.date_prescription DESC
            ''')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]


@app.post("/api/prescriptions", response_model=Prescription)
async def create_prescription(prescription: PrescriptionBase):
    """Créer une nouvelle prescription"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO prescriptions (patient_id, date_prescription, medicaments, 
                                     posologie, duree, notes, praticien)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (
            prescription.patient_id, prescription.date_prescription,
            prescription.medicaments, prescription.posologie,
            prescription.duree, prescription.notes, prescription.praticien
        ))
        conn.commit()

        prescription_id = cursor.lastrowid
        cursor.execute('SELECT * FROM prescriptions WHERE id = ?', (prescription_id,))
        return dict(cursor.fetchone())


@app.delete("/api/prescriptions/{prescription_id}")
async def delete_prescription(prescription_id: int):
    """Supprimer une prescription"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM prescriptions WHERE id = ?', (prescription_id,))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Prescription non trouvée")

        return {"message": "Prescription supprimée avec succès"}


# ===== RADIOGRAPHIES =====

@app.get("/api/radiographies", response_model=List[dict])
async def get_radiographies(patient_id: Optional[int] = None):
    """Récupérer toutes les radiographies"""
    with get_db() as conn:
        cursor = conn.cursor()
        if patient_id:
            cursor.execute('''
                SELECT x.*, p.nom, p.prenom 
                FROM radiographies x
                JOIN patients p ON x.patient_id = p.id
                WHERE x.patient_id = ?
                ORDER BY x.date_radio DESC
            ''', (patient_id,))
        else:
            cursor.execute('''
                SELECT x.*, p.nom, p.prenom 
                FROM radiographies x
                JOIN patients p ON x.patient_id = p.id
                ORDER BY x.date_radio DESC
            ''')

        rows = cursor.fetchall()
        return [dict(row) for row in rows]


@app.post("/api/radiographies", response_model=Radiographie)
async def create_radiographie(radio: RadiographieBase):
    """Créer une nouvelle radiographie"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO radiographies (patient_id, date_radio, type_radio, zone, fichier_path, notes)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (
            radio.patient_id, radio.date_radio, radio.type_radio,
            radio.zone, radio.fichier_path, radio.notes
        ))
        conn.commit()

        radio_id = cursor.lastrowid
        cursor.execute('SELECT * FROM radiographies WHERE id = ?', (radio_id,))
        return dict(cursor.fetchone())


@app.delete("/api/radiographies/{radio_id}")
async def delete_radiographie(radio_id: int):
    """Supprimer une radiographie"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM radiographies WHERE id = ?', (radio_id,))
        conn.commit()

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Radiographie non trouvée")

        return {"message": "Radiographie supprimée avec succès"}


@app.post("/api/radiographies/upload")
async def upload_radiographie(
        file: UploadFile = File(...),
        patient_id: int = Form(...),
        date_radio: str = Form(...),
        type_radio: str = Form(...),
        zone: Optional[str] = Form(None),
        notes: Optional[str] = Form(None)
):
    """Upload d'une radiographie avec fichier"""

    # Générer un nom de fichier unique
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    file_extension = file.filename.split('.')[-1]
    filename = f"{patient_id}_{timestamp}.{file_extension}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    # Sauvegarder le fichier
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # Enregistrer en base de données
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('''
            INSERT INTO radiographies (patient_id, date_radio, type_radio, zone, fichier_path, notes)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (patient_id, date_radio, type_radio, zone, file_path, notes))
        conn.commit()

        radio_id = cursor.lastrowid
        cursor.execute('SELECT * FROM radiographies WHERE id = ?', (radio_id,))
        return dict(cursor.fetchone())


@app.get("/api/radiographies/{radio_id}/image")
async def get_radiographie_image(radio_id: int):
    """Récupérer l'image d'une radiographie"""
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute('SELECT fichier_path FROM radiographies WHERE id = ?', (radio_id,))
        result = cursor.fetchone()

        if not result or not result[0]:
            raise HTTPException(status_code=404, detail="Image non trouvée")

        file_path = result[0]
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="Fichier non trouvé")

        return FileResponse(file_path)

# ===== STATISTIQUES =====

@app.get("/api/stats/dashboard")
async def get_dashboard_stats():
    """Récupérer les statistiques du tableau de bord"""
    with get_db() as conn:
        cursor = conn.cursor()

        # Nombre total de patients
        cursor.execute('SELECT COUNT(*) as total FROM patients')
        nb_patients = cursor.fetchone()[0]

        # RDV aujourd'hui
        cursor.execute('''
            SELECT COUNT(*) as total FROM rendez_vous 
            WHERE DATE(date_heure) = DATE('now')
        ''')
        rdv_today = cursor.fetchone()[0]

        # Factures impayées
        cursor.execute('''
            SELECT COUNT(*) as total FROM factures 
            WHERE statut_paiement = 'impayé'
        ''')
        factures_impayees = cursor.fetchone()[0]

        # RDV cette semaine
        cursor.execute('''
            SELECT COUNT(*) as total FROM rendez_vous 
            WHERE date_heure BETWEEN DATE('now', 'weekday 0', '-7 days') 
            AND DATE('now', 'weekday 0')
        ''')
        rdv_week = cursor.fetchone()[0]

        return {
            "nb_patients": nb_patients,
            "rdv_today": rdv_today,
            "factures_impayees": factures_impayees,
            "rdv_week": rdv_week
        }


@app.get("/api/stats/revenus")
async def get_revenus_stats():
    """Récupérer les statistiques de revenus"""
    with get_db() as conn:
        cursor = conn.cursor()

        # Revenus du mois en cours
        cursor.execute('''
            SELECT SUM(montant_paye) as total 
            FROM factures 
            WHERE strftime('%Y-%m', date_facture) = strftime('%Y-%m', 'now')
        ''')
        revenus_mois = cursor.fetchone()[0] or 0

        # Revenus de l'année
        cursor.execute('''
            SELECT SUM(montant_paye) as total 
            FROM factures 
            WHERE strftime('%Y', date_facture) = strftime('%Y', 'now')
        ''')
        revenus_annee = cursor.fetchone()[0] or 0

        # Créances (impayées)
        cursor.execute('''
            SELECT SUM(montant_total - montant_paye) as total 
            FROM factures 
            WHERE statut_paiement != 'payé'
        ''')
        creances = cursor.fetchone()[0] or 0

        # Revenus par mois (12 derniers mois)
        cursor.execute('''
            SELECT 
                strftime('%Y-%m', date_facture) as mois,
                SUM(montant_paye) as total
            FROM factures
            WHERE date_facture >= date('now', '-12 months')
            GROUP BY strftime('%Y-%m', date_facture)
            ORDER BY mois
        ''')
        revenus_par_mois = [{"mois": row[0], "total": row[1]} for row in cursor.fetchall()]

        return {
            "revenus_mois": revenus_mois,
            "revenus_annee": revenus_annee,
            "creances": creances,
            "revenus_par_mois": revenus_par_mois
        }



PRIVACY_HTML = """
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Politique de confidentialité – Toothly</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="index,follow">
  <style>
    :root { --w: 800px; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol"; line-height: 1.6; margin: 0; }
    main { max-width: var(--w); margin: 2rem auto; padding: 0 1rem; }
    h1 { font-size: 1.8rem; margin: 0 0 0.75rem; }
    h2 { font-size: 1.15rem; margin-top: 1.5rem; }
    p, li { color: #222; }
    .muted { color: #666; font-size: 0.95rem; }
    a { color: inherit; text-decoration: underline; }
    footer { margin-top: 2rem; font-size: 0.9rem; color: #666; }
  </style>
</head>
<body>
  <main>
    <h1>Politique de confidentialité de Toothly</h1>
    <p class="muted"><strong>Date d’entrée en vigueur&nbsp;:</strong> 9 octobre 2025</p>

    <h2>1) Présentation</h2>
    <p><strong>Éditeur&nbsp;:</strong> Toothly Apps («&nbsp;Toothly Apps&nbsp;»). Contact&nbsp;: <a href="mailto:privacy@toothly.app">privacy@toothly.app</a>. Pays&nbsp;: France.</p>

    <h2>2) Données collectées</h2>
    <p><strong>Nous ne collectons, ne stockons ni ne partageons aucune donnée personnelle sur nos serveurs.</strong></p>
    <p>Toutes les données générées par l’application restent <strong>localement</strong> sur votre appareil. Nous n’y avons pas accès.</p>

    <h2>3) Suivi et tiers</h2>
    <p>Nous n’utilisons <strong>aucun</strong> outil d’analyse, de publicité ou de suivi tiers. Aucun pistage inter-sites/inter-apps.</p>

    <h2>4) Journaux et diagnostics</h2>
    <p>Nous ne recevons pas de rapports d’erreur automatiquement. Si vous nous contactez, les informations transmises servent uniquement à traiter votre demande.</p>

    <h2>5) Mineurs</h2>
    <p>L’app n’est pas destinée aux enfants de moins de 13/16 ans. Nous ne collectons pas sciemment de données d’enfants.</p>

    <h2>6) Modifications</h2>
    <p>Nous mettrons à jour cette page en cas d’évolution et indiquerons la nouvelle date d’entrée en vigueur.</p>

    <h2>7) Contact</h2>
    <p>Pour toute question, écrivez-nous à&nbsp;: <a href="mailto:privacy@toothly.app">privacy@toothly.app</a>.</p>

    <footer class="muted">
      Remarque App Store&nbsp;: dans App Store Connect, sélectionnez «&nbsp;Données non collectées&nbsp;» si cette politique s’applique toujours.
    </footer>
  </main>
</body>
</html>
"""


@app.get("/politique-confidentialite", response_class=HTMLResponse)
def privacy_fr():
    return PRIVACY_HTML

# Lancer avec: uvicorn main:app --reload
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
