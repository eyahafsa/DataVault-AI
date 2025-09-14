#!/usr/bin/env python3
"""
FastAPI Backend intégré avec l'agent NLQ intelligent existant
Connecté à la vraie base de données sales_hub.db
"""

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import sqlite3
import json
from datetime import datetime, timedelta
import sys
import os

# Ajouter le chemin vers l'agent intelligent existant
sys.path.append('text2sql/explore')

try:
    from agent_intelligent import IntelligentNLQAgent
    print("✅ Agent intelligent importé avec succès")
except ImportError as e:
    print(f"❌ Erreur import agent: {e}")
    IntelligentNLQAgent = None

# Configuration de l'application
app = FastAPI(
    title="Text2SQL API Intégrée",
    description="Backend complet avec NLQ intelligent et vraies données",
    version="2.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration de la base de données
DATABASE_PATH = "text2sql/data/sql/sales_hub.db"

# Initialiser l'agent NLQ intelligent
nlq_agent = None
if IntelligentNLQAgent:
    try:
        nlq_agent = IntelligentNLQAgent(db_path=DATABASE_PATH)
        print("🤖 Agent NLQ intelligent initialisé")
    except Exception as e:
        print(f"❌ Erreur initialisation agent: {e}")

# Modèles Pydantic
class NLQRequest(BaseModel):
    query_text: str
    user_id: Optional[int] = 1

class NLQResponse(BaseModel):
    success: bool
    response_text: str
    generated_sql: Optional[str] = None
    result_data: Optional[List[Dict]] = None
    execution_time: Optional[float] = None
    error: Optional[str] = None

# Fonctions utilitaires pour la base de données
def get_db_connection():
    """Connexion à la base de données"""
    try:
        conn = sqlite3.connect(DATABASE_PATH)
        conn.row_factory = sqlite3.Row
        return conn
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur de connexion à la base: {str(e)}")

def execute_query(query: str, params: tuple = ()) -> List[Dict]:
    """Exécuter une requête SQL et retourner les résultats"""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur SQL: {str(e)}")
    finally:
        conn.close()

# ======================================
# ENDPOINTS PRINCIPAUX
# ======================================

@app.get("/")
def read_root():
    return {
        "message": "Text2SQL API Intégrée - Backend complet avec NLQ",
        "version": "2.0.0",
        "features": [
            "NLQ Agent intelligent avec 6 clés Gemini",
            "Vraie base de données sales_hub.db",
            "Dashboards CRA, Projects, Time-off",
            "Analytics en temps réel"
        ],
        "endpoints": {
            "health": "/health",
            "docs": "/docs",
            "nlq": "/api/v1/analytics/nlq/query",
            "users": "/api/v1/users",
            "projects": "/api/v1/projects",
            "cra": "/api/v1/cra",
            "timeoff": "/api/v1/timeoff"
        }
    }

@app.get("/health")
def health_check():
    """Vérification de santé du système"""
    nlq_status = "disponible" if nlq_agent else "non disponible"
    
    # Tester la connexion à la base
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM users")
        user_count = cursor.fetchone()["count"]
        conn.close()
        db_status = f"connectée ({user_count} utilisateurs)"
    except Exception as e:
        db_status = f"erreur: {str(e)}"
    
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "database": db_status,
        "nlq_agent": nlq_status,
        "gemini_keys": nlq_agent.llm.get_status() if nlq_agent else None
    }

# ======================================
# NLQ ENDPOINTS - AGENT INTELLIGENT
# ======================================

@app.post("/api/v1/analytics/nlq/query")
def process_nlq_query(request: dict):
    """Traitement des requêtes en langage naturel avec l'agent intelligent"""
    if not nlq_agent:
        return {
            "success": False,
            "response_text": "L'agent NLQ n'est pas disponible",
            "message": "L'agent NLQ n'est pas disponible",
            "error": "Agent non initialisé"
        }
    
    query_text = request.get("query_text", "")
    start_time = datetime.now()
    
    try:
        # Utiliser l'agent intelligent existant
        result = nlq_agent.process_query(query_text)
        
        execution_time = (datetime.now() - start_time).total_seconds()
        
        return {
            "success": True,
            "response_text": result,  # La réponse amicale avec emojis pour le frontend
            "message": result,  # Pour la compatibilité
            "data": [],
            "result_data": [],  # Pour le frontend
            "execution_time": execution_time,
            "timestamp": datetime.now().isoformat()
        }
    
    except Exception as e:
        execution_time = (datetime.now() - start_time).total_seconds()
        error_message = f"Désolé Eya, j'ai rencontré une erreur: {str(e)}"
        return {
            "success": False,
            "response_text": error_message,
            "message": error_message,
            "error": str(e),
            "execution_time": execution_time
        }

@app.post("/nlq")
def simple_nlq(request: dict):
    """Endpoint NLQ simple pour compatibilité"""
    return process_nlq_query(request)

@app.get("/api/v1/analytics/nlq/history")
def get_nlq_history(limit: int = 10):
    """Récupérer l'historique des requêtes NLQ"""
    return {
        "success": True,
        "data": [],
        "count": 0
    }

# ======================================
# USERS ENDPOINTS
# ======================================

@app.get("/api/v1/analytics/users")
@app.get("/api/v1/users")
def get_users():
    """Récupérer tous les utilisateurs"""
    try:
        query = """
        SELECT 
            id, 
            (first_name || ' ' || last_name) as name, 
            email, 
            role, 
            department, 
            created_at
        FROM users 
        ORDER BY created_at DESC
        LIMIT 100
        """
        users = execute_query(query)
        return {"success": True, "data": users, "count": len(users)}
    except Exception as e:
        return {"success": False, "error": str(e), "data": []}

# ======================================
# PROJECTS ENDPOINTS
# ======================================

@app.get("/api/v1/analytics/projects")
@app.get("/api/v1/projects")
def get_projects():
    """Récupérer tous les projets"""
    try:
        query = """
        SELECT 
            p.project_id as id,
            p.project_name as name,
            COALESCE(p.status, 'Unknown') as status,
            COALESCE(p.revenue, 0) as budget,
            COALESCE(p.revenue, 0) as revenue,
            COALESCE(c.company_name, 'N/A') as client_name,
            p.created_at,
            p.start_date,
            COALESCE(p.project_type, 'General') as project_type,
            COALESCE(p.priority, 'medium') as priority,
            COALESCE(p.estimated_hours, 0) as estimated_hours,
            COALESCE(p.actual_hours, 0) as actual_hours
        FROM projects p
        LEFT JOIN clients c ON p.client_id = c.client_id
        ORDER BY p.created_at DESC
        LIMIT 100
        """
        projects = execute_query(query)
        return {"success": True, "data": projects, "count": len(projects)}
    except Exception as e:
        print(f"Error in get_projects: {e}")
        return {"success": False, "error": str(e), "data": []}

@app.get("/api/v1/projects/analytics")
def get_project_analytics():
    """Analytics des projets"""
    return get_projects()

# ======================================
# CRA ENDPOINTS
# ======================================

@app.get("/api/v1/analytics/cra")
@app.get("/api/v1/cra")
def get_cra_entries():
    """Récupérer les entrées CRA"""
    try:
        query = """
        SELECT 
            c.id,
            COALESCE(u.first_name || ' ' || u.last_name, 'Unknown User') as user_name,
            COALESCE(p.project_name, 'No Project') as project_name,
            c.date,
            COALESCE(c.hours_worked, 0) as hours_worked,
            COALESCE(c.status, 'pending') as status,
            COALESCE(c.description, '') as description,
            COALESCE(c.activity_type, 'general') as activity_type,
            COALESCE(c.billable, 1) as billable,
            c.created_at,
            c.user_id,
            c.project_id
        FROM cra_entries c
        JOIN users u ON c.user_id = u.id
        LEFT JOIN projects p ON c.project_id = p.project_id
        ORDER BY c.date DESC
        LIMIT 100
        """
        raw_entries = execute_query(query)
        
        # Transform to match frontend expected structure
        formatted_entries = []
        for entry in raw_entries:
            formatted_entry = {
                "id": entry["id"],
                "date": entry["date"],
                "hours": entry["hours_worked"],
                "description": entry["description"],
                "status": entry["status"],
                "activity_type": entry["activity_type"],
                "billable": entry["billable"],
                "created_at": entry["created_at"],
                "employee": {
                    "id": entry["user_id"],
                    "name": entry["user_name"]
                },
                "project": {
                    "id": entry["project_id"] or 0,
                    "name": entry["project_name"]
                }
            }
            formatted_entries.append(formatted_entry)
        
        return {"success": True, "data": formatted_entries, "count": len(formatted_entries)}
    except Exception as e:
        print(f"Error in get_cra_entries: {e}")
        return {"success": False, "error": str(e), "data": []}

@app.get("/api/v1/cra/analytics")
def get_cra_analytics():
    """Analytics des CRA"""
    return get_cra_entries()

# ======================================
# TIME-OFF ENDPOINTS
# ======================================

@app.get("/api/v1/analytics/time-off")
@app.get("/api/v1/timeoff")
def get_timeoff_requests():
    """Récupérer les demandes de congés"""
    try:
        query = """
        SELECT 
            t.id,
            t.user_id,
            COALESCE(u.first_name || ' ' || u.last_name, 'Unknown User') as user_name,
            t.start_date,
            t.end_date,
            COALESCE(t.total_days, 0) as total_days,
            COALESCE(t.type, 'vacation') as type,
            COALESCE(t.status, 'pending') as status,
            COALESCE(t.reason, '') as reason,
            t.requested_at as created_at
        FROM time_off_requests t
        JOIN users u ON t.user_id = u.id
        ORDER BY t.start_date DESC
        LIMIT 100
        """
        raw_requests = execute_query(query)
        
        # Transform to match frontend expected structure
        formatted_requests = []
        for request in raw_requests:
            formatted_request = {
                "id": request["id"],
                "start_date": request["start_date"],
                "end_date": request["end_date"],
                "days_count": request["total_days"],
                "type": request["type"],
                "status": request["status"],
                "reason": request["reason"],
                "created_at": request["created_at"],
                "employee": {
                    "id": request["user_id"],
                    "name": request["user_name"]
                }
            }
            formatted_requests.append(formatted_request)
        
        return {"success": True, "data": formatted_requests, "count": len(formatted_requests)}
    except Exception as e:
        print(f"Error in get_timeoff_requests: {e}")
        return {"success": False, "error": str(e), "data": []}

@app.get("/api/v1/timeoff/analytics")
def get_timeoff_analytics():
    """Analytics des congés"""
    return get_timeoff_requests()

# ======================================
# DASHBOARD STATS
# ======================================

@app.get("/api/v1/analytics/dashboard-stats")
def get_dashboard_stats():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Get basic counts
        cursor.execute("SELECT COUNT(*) FROM users")
        total_users = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM projects")
        total_projects = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM cra_entries")
        total_cra_entries = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM time_off_requests WHERE status = 'pending'")
        pending_time_off = cursor.fetchone()[0]
        
        # Get revenue summary
        cursor.execute("SELECT SUM(revenue) FROM projects WHERE status = 'active'")
        active_revenue = cursor.fetchone()[0] or 0
        
        conn.close()
        
        return {
            "success": True,
            "data": {
                "total_users": total_users,
                "total_projects": total_projects,
                "total_cra_entries": total_cra_entries,
                "pending_time_off": pending_time_off,
                "active_revenue": active_revenue
            }
        }
    except Exception as e:
        return {"success": False, "error": str(e), "data": {}}

# ======================================
# LANCEMENT DU SERVEUR
# ======================================

if __name__ == "__main__":
    import uvicorn
    print("🚀 Démarrage du serveur FastAPI intégré...")
    print(f"📊 Base de données: {DATABASE_PATH}")
    print(f"🤖 Agent NLQ: {'✅ Actif' if nlq_agent else '❌ Inactif'}")
    
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=8006,  # Changed to port 8006 to avoid conflicts
        reload=False
    )