"""
Configuration de la base de données SQLite pour Toothly
Gestion des connexions et initialisation des tables
"""
import sqlite3
from contextlib import contextmanager

# Configuration
DB_PATH = "toothly.db"

@contextmanager
def get_db():
    """Context manager pour la connexion à la base de données"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def init_database():
    """Initialiser toutes les tables de la base de données"""
    with get_db() as conn:
        cursor = conn.cursor()

        # Table Patients
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS patients (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                nom TEXT NOT NULL,
                prenom TEXT NOT NULL,
                date_naissance DATE,
                sexe TEXT,
                telephone TEXT,
                email TEXT,
                adresse TEXT,
                ville TEXT,
                code_postal TEXT,
                numero_securite_sociale TEXT,
                mutuelle TEXT,
                numero_mutuelle TEXT,
                allergies TEXT,
                maladies_chroniques TEXT,
                medicaments TEXT,
                groupe_sanguin TEXT,
                notes_medicales TEXT,
                date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                derniere_visite DATE
            )
        ''')

        # Table Rendez-vous
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS rendez_vous (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER,
                date_heure TIMESTAMP NOT NULL,
                duree INTEGER DEFAULT 30,
                type_consultation TEXT,
                motif TEXT,
                statut TEXT DEFAULT 'prévu',
                salle TEXT,
                praticien TEXT,
                notes TEXT,
                rappel_envoye INTEGER DEFAULT 0,
                FOREIGN KEY (patient_id) REFERENCES patients (id)
            )
        ''')

        # Table Traitements
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS traitements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER,
                date_soin DATE NOT NULL,
                dent_numero TEXT,
                type_soin TEXT NOT NULL,
                description TEXT,
                cout REAL,
                statut TEXT DEFAULT 'en cours',
                praticien TEXT,
                notes TEXT,
                FOREIGN KEY (patient_id) REFERENCES patients (id)
            )
        ''')

        # Table Radiographies
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS radiographies (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER,
                date_radio DATE NOT NULL,
                type_radio TEXT,
                zone TEXT,
                fichier_path TEXT,
                notes TEXT,
                FOREIGN KEY (patient_id) REFERENCES patients (id)
            )
        ''')

        # Table Factures
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS factures (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER,
                numero_facture TEXT UNIQUE,
                date_facture DATE NOT NULL,
                montant_total REAL NOT NULL,
                montant_paye REAL DEFAULT 0,
                statut_paiement TEXT DEFAULT 'impayé',
                mode_paiement TEXT,
                notes TEXT,
                FOREIGN KEY (patient_id) REFERENCES patients (id)
            )
        ''')

        # Table Prescriptions
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS prescriptions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER,
                date_prescription DATE NOT NULL,
                medicaments TEXT NOT NULL,
                posologie TEXT,
                duree TEXT,
                notes TEXT,
                praticien TEXT,
                FOREIGN KEY (patient_id) REFERENCES patients (id)
            )
        ''')

        # Table Rappels
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS rappels (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                patient_id INTEGER,
                date_rappel DATE NOT NULL,
                type_rappel TEXT,
                message TEXT,
                statut TEXT DEFAULT 'en attente',
                envoye_le TIMESTAMP,
                FOREIGN KEY (patient_id) REFERENCES patients (id)
            )
        ''')

        conn.commit()
        print("✅ Base de données initialisée avec succès")

if __name__ == "__main__":
    # Test de la connexion
    init_database()
    print("Base de données prête!")
