"""
Modèles Pydantic pour l'API Toothly
Ces modèles sont déjà définis dans main.py
Ce fichier est optionnel mais permet une meilleure organisation
"""
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date

# ============= PATIENTS =============

class PatientBase(BaseModel):
    nom: str
    prenom: str
    date_naissance: Optional[str] = None
    sexe: Optional[str] = None
    telephone: Optional[str] = None
    email: Optional[str] = None
    adresse: Optional[str] = None
    ville: Optional[str] = None
    code_postal: Optional[str] = None
    numero_securite_sociale: Optional[str] = None
    mutuelle: Optional[str] = None
    numero_mutuelle: Optional[str] = None
    allergies: Optional[str] = None
    maladies_chroniques: Optional[str] = None
    medicaments: Optional[str] = None
    groupe_sanguin: Optional[str] = None
    notes_medicales: Optional[str] = None

class Patient(PatientBase):
    id: int
    date_creation: str
    derniere_visite: Optional[str] = None

# ============= RENDEZ-VOUS =============

class RendezVousBase(BaseModel):
    patient_id: int
    date_heure: str
    duree: int = 30
    type_consultation: str
    motif: Optional[str] = None
    statut: str = "prévu"
    salle: Optional[str] = None
    praticien: Optional[str] = None
    notes: Optional[str] = None

class RendezVous(RendezVousBase):
    id: int
    rappel_envoye: int = 0

# ============= TRAITEMENTS =============

class TraitementBase(BaseModel):
    patient_id: int
    date_soin: str
    dent_numero: Optional[str] = None
    type_soin: str
    description: Optional[str] = None
    cout: Optional[float] = None
    statut: str = "en cours"
    praticien: Optional[str] = None
    notes: Optional[str] = None

class Traitement(TraitementBase):
    id: int

# ============= FACTURES =============

class FactureBase(BaseModel):
    patient_id: int
    numero_facture: str
    date_facture: str
    montant_total: float
    montant_paye: float = 0
    statut_paiement: str = "impayé"
    mode_paiement: Optional[str] = None
    notes: Optional[str] = None

class Facture(FactureBase):
    id: int

# ============= PRESCRIPTIONS =============

class PrescriptionBase(BaseModel):
    patient_id: int
    date_prescription: str
    medicaments: str
    posologie: Optional[str] = None
    duree: Optional[str] = None
    notes: Optional[str] = None
    praticien: Optional[str] = None

class Prescription(PrescriptionBase):
    id: int

# ============= RADIOGRAPHIES =============

class RadiographieBase(BaseModel):
    patient_id: int
    date_radio: str
    type_radio: str
    zone: Optional[str] = None
    fichier_path: Optional[str] = None
    notes: Optional[str] = None

class Radiographie(RadiographieBase):
    id: int

# ============= RAPPELS =============

class RappelBase(BaseModel):
    patient_id: int
    date_rappel: str
    type_rappel: str
    message: Optional[str] = None
    statut: str = "en attente"

class Rappel(RappelBase):
    id: int
    envoye_le: Optional[str] = None
