#!/usr/bin/env python3
"""
Agent NLQ Intelligent avec système de rotation des clés API Gemini
Réponses naturelles et reconnaissance de l'utilisateur
"""

import sqlite3
from datetime import datetime, timedelta
import os
from rotating_gemini import RotatingGeminiClient
from dotenv import load_dotenv

# Charger les variables d'environnement
load_dotenv()

class IntelligentNLQAgent:
    def __init__(self, db_path=None):
        # Fix database path resolution
        if db_path is None:
            # Get the absolute path relative to this file
            current_dir = os.path.dirname(os.path.abspath(__file__))
            self.db_path = os.path.join(current_dir, "..", "data", "sql", "sales_hub.db")
            self.db_path = os.path.normpath(self.db_path)  # Normalize the path
        else:
            self.db_path = db_path
        
        # Verify database exists
        if not os.path.exists(self.db_path):
            raise FileNotFoundError(f"Database not found at: {self.db_path}")
        
        print(f"📊 Database path: {self.db_path}")
        
        # Initialiser le client Gemini avec rotation
        self.llm = RotatingGeminiClient(
            base_cooldown=60,
            max_retries=3,
            exponential_backoff=True
        )
        
        print(f"🔄 Agent NLQ Intelligent initialisé avec {self.llm.get_status()['total_keys']} clés API")
        
        # Schéma de la base de données pour le contexte
        self.schema_context = self._get_schema_context()
        
        # Profil utilisateur principal
        self.user_profile = {
            "name": "Eya Hafsa",
            "role": "Product Owner",
            "user_id": 5,  # ID réel d'Eya dans la base de données
            "preferences": {
                "language": "français",
                "response_style": "amical et professionnel"
            }
        }
    
    def _get_schema_context(self):
        """Récupère le schéma de la base pour le contexte LLM avec informations détaillées"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            # Récupérer toutes les tables
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
            tables = cursor.fetchall()
            
            schema_info = "🏗️ SCHÉMA COMPLET DE LA BASE DE DONNÉES:\n\n"
            
            for table in tables:
                table_name = table[0]
                cursor.execute(f"PRAGMA table_info({table_name})")
                columns = cursor.fetchall()
                
                # Compter les enregistrements
                cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
                count = cursor.fetchone()[0]
                
                schema_info += f"📋 Table: {table_name} ({count} enregistrements)\n"
                for col in columns:
                    col_name, col_type, not_null, default, pk = col[1], col[2], col[3], col[4], col[5]
                    pk_marker = " 🔑 PK" if pk else ""
                    null_marker = " NOT NULL" if not_null else ""
                    schema_info += f"  - {col_name} ({col_type}){pk_marker}{null_marker}\n"
                
                # Ajouter des échantillons de données pour les tables importantes
                if table_name in ['clients', 'projects', 'users']:
                    cursor.execute(f"SELECT * FROM {table_name} LIMIT 3")
                    samples = cursor.fetchall()
                    if samples:
                        column_names = [desc[0] for desc in cursor.description]
                        schema_info += f"  📊 Échantillons:\n"
                        for sample in samples:
                            sample_dict = dict(zip(column_names, sample))
                            schema_info += f"    {sample_dict}\n"
                
                schema_info += "\n"
            
            # Ajouter des informations sur les relations importantes
            schema_info += """🔗 RELATIONS IMPORTANTES:
- cra_entries.user_id → users.id
- cra_entries.project_id → projects.project_id  
- projects.client_id → clients.client_id
- time_off_requests.user_id → users.id
- expenses.user_id → users.id

🎯 EYA HAFSA (USER_ID = 5):
- Utilise "mes/mon/ma" → user_id = 5
- Product Owner principal du système

📅 STATUTS COURANTS:
- Clients: 'Active', 'Inactive', 'Prospect'  
- Projets: 'Ongoing', 'In Progress', 'Completed', 'On Hold'
- CRA: 'approved', 'pending', 'rejected'
- Congés: 'approved', 'pending', 'rejected'
- Types congés: 'vacation', 'sick', 'personal', 'maternity', 'paternity'

"""
            
            conn.close()
            return schema_info
            
        except Exception as e:
            return f"❌ Erreur lors de la récupération du schéma: {e}"
    
    def _execute_sql(self, query):
        """Exécute une requête SQL et retourne les résultats"""
        try:
            conn = sqlite3.connect(self.db_path)
            cursor = conn.cursor()
            
            # Si c'est une requête SELECT
            if query.strip().upper().startswith('SELECT'):
                cursor.execute(query)
                results = cursor.fetchall()
                columns = [description[0] for description in cursor.description]
                conn.close()
                return {"success": True, "data": results, "columns": columns}
            
            # Si c'est une requête INSERT/UPDATE/DELETE
            else:
                cursor.execute(query)
                conn.commit()
                affected_rows = cursor.rowcount
                last_id = cursor.lastrowid
                conn.close()
                return {
                    "success": True, 
                    "message": f"Requête exécutée avec succès. {affected_rows} ligne(s) affectée(s).",
                    "last_id": last_id,
                    "affected_rows": affected_rows
                }
                
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    def _generate_natural_response(self, user_query, sql_results, sql_query):
        """Génère une réponse naturelle multilingue basée sur les résultats SQL"""
        
        # Simple smart prompt that lets Gemini handle language naturally
        response_prompt = f"""You are an intelligent AI assistant helping Eya Hafsa (Product Owner) with her database.

USER CONTEXT:
- Name: Eya Hafsa
- Role: Product Owner
- Communication style: Friendly and professional

USER QUERY: "{user_query}"
GENERATED SQL: {sql_query}
SQL RESULTS: {sql_results}

INSTRUCTIONS:
1. Respond in the SAME LANGUAGE as the user's question
2. Address Eya directly when appropriate
3. Explain results clearly and helpfully
4. If it's an insert/update, confirm what was done
5. Add insights or suggestions when relevant
6. Use emojis to make the response more pleasant
7. Be concise but informative

NATURAL RESPONSE:"""

        try:
            natural_response = self.llm.ask_gemini(response_prompt)
            return natural_response.strip()
        except Exception as e:
            # Fallback en cas d'erreur
            if sql_results.get("success"):
                if "data" in sql_results:
                    count = len(sql_results["data"])
                    return f"✅ Voici vos résultats Eya ! J'ai trouvé {count} enregistrement(s). {sql_results}"
                else:
                    return f"✅ Parfait Eya ! {sql_results.get('message', 'Opération réussie')}"
            else:
                return f"❌ Désolé Eya, il y a eu un problème : {sql_results.get('error', 'Erreur inconnue')}"
    
    def process_query(self, user_query):
        """Traite une requête en langage naturel avec réponse intelligente"""
        
        # Prompt système intelligent multilingue pour la génération SQL
        sql_prompt = f"""🤖 EXPERT SQL INTELLIGENT pour Eya Hafsa (Product Owner)

{self.schema_context}

🎯 CONTEXTE UTILISATEUR:
- Eya Hafsa est Product Owner (user_id = 5)
- Quand elle dit "mes/mon/ma/je" → user_id = 5
- Quand elle dit "my/mine/I" → user_id = 5

🧠 INTELLIGENCE MULTILINGUE - MAPPINGS PRÉCIS:

🔍 TERMES FRANÇAIS → SQL:
• "clients actifs" → clients WHERE client_status = 'Active'
• "projets en cours" → projects WHERE status IN ('Ongoing', 'In Progress')  
• "employés/utilisateurs" → users WHERE is_active = 1
• "congés/vacances" → time_off_requests WHERE type = 'vacation'
• "CRA/temps passé" → cra_entries
• "cette semaine" → date >= DATE('now', 'weekday 1', '-7 days')
• "ce mois" → date >= DATE('now', 'start of month')
• "aujourd'hui" → date = DATE('now')

🔍 TERMES ANGLAIS → SQL:
• "active clients" → clients WHERE client_status = 'Active'
• "ongoing projects" → projects WHERE status IN ('Ongoing', 'In Progress')
• "employees/users" → users WHERE is_active = 1  
• "time off/vacation" → time_off_requests WHERE type = 'vacation'
• "this week" → date >= DATE('now', 'weekday 1', '-7 days')
• "this month" → date >= DATE('now', 'start of month')
• "today" → date = DATE('now')

⚡ RÈGLES CRITIQUES:
1. Utilise UNIQUEMENT les noms de tables/colonnes EXACTS du schéma
2. Pour les JOINs, respecte les relations définies
3. Dates en format ISO: 'YYYY-MM-DD'
4. Sois INTELLIGENT: adapte les termes aux vraies valeurs DB
5. RÉPONDS UNIQUEMENT avec la requête SQL, RIEN D'AUTRE

💡 EXEMPLES INTELLIGENTS:
• "combien de clients" → SELECT COUNT(*) FROM clients
• "mes congés approuvés" → SELECT * FROM time_off_requests WHERE user_id=5 AND status='approved'  
• "projets actifs avec clients" → SELECT p.*, c.company_name FROM projects p JOIN clients c ON p.client_id=c.client_id WHERE p.status IN ('Ongoing','In Progress')

Question d'Eya: {user_query}

SQL Query:"""

        try:
            print(f"🤖 Eya demande: '{user_query}'")
            
            # Générer la requête SQL
            sql_query = self.llm.ask_gemini(sql_prompt)
            
            # Nettoyer la réponse
            sql_query = sql_query.strip()
            if sql_query.startswith('```sql'):
                sql_query = sql_query[6:]
            if sql_query.startswith('```'):
                sql_query = sql_query[3:]
            if sql_query.endswith('```'):
                sql_query = sql_query[:-3]
            sql_query = sql_query.strip()
            
            print(f"🔍 SQL généré: {sql_query}")
            
            # Exécuter la requête
            sql_results = self._execute_sql(sql_query)
            
            # Générer une réponse naturelle
            natural_response = self._generate_natural_response(user_query, sql_results, sql_query)
            
            # Afficher le statut des clés API
            status = self.llm.get_status()
            api_status = f"\n\n🔧 Statut API: {status['available_keys']}/{status['total_keys']} clés disponibles"
            
            return natural_response + api_status
            
        except Exception as e:
            return f"❌ Désolé Eya, il y a eu un problème technique : {str(e)}"
    
    def get_api_status(self):
        """Retourne le statut détaillé des clés API"""
        return self.llm.get_status()
    
    def get_user_info(self):
        """Retourne les informations de l'utilisateur principal"""
        return self.user_profile

# Test rapide
if __name__ == "__main__":
    print("🚀 Test de l'agent intelligent...")
    
    agent = IntelligentNLQAgent()
    
    # Tests avec Eya
    test_queries = [
        "Salut, combien de clients avons-nous ?",
        "Je veux voir mes demandes de congé",
        "Ajouter un nouveau client : TechCorp",
        "Qui suis-je dans le système ?"
    ]
    
    for query in test_queries:
        print(f"\n{'='*60}")
        print(f"Eya: {query}")
        print(f"{'='*60}")
        result = agent.process_query(query)
        print(f"Assistant: {result}")
        print()
    
    # Info utilisateur
    print("👤 Profil utilisateur:", agent.get_user_info())
