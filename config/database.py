"""
MySQL Database Connection Pool & Query Helpers for RentEase
Reads connection parameters strictly from environment variables.
"""

import os
from dotenv import load_dotenv
import mysql.connector
from mysql.connector import pooling, Error

load_dotenv()

_connection_pool = None


def _get_pool():
    global _connection_pool
    if _connection_pool is None:
        _connection_pool = pooling.MySQLConnectionPool(
            pool_name="rentease_pool",
            pool_size=int(os.getenv("DB_POOL_SIZE", "5")),
            pool_reset_session=True,
            host=os.getenv("DB_HOST", "localhost"),
            port=int(os.getenv("DB_PORT", "3306")),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME", "real_estate_rental_db"),
            charset="utf8mb4",
            collation="utf8mb4_unicode_ci",
        )
    return _connection_pool


def get_db_connection():
    """Returns a pooled MySQL connection."""
    return _get_pool().get_connection()


def execute_query(query, params=None, fetch_one=False, fetch_all=False, commit=False):
    """
    Executes a parameterized SQL query safely.
    Returns (result, last_insert_id).
    """
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(query, params or ())

        result = None
        if fetch_one:
            result = cursor.fetchone()
        elif fetch_all:
            result = cursor.fetchall()

        last_id = cursor.lastrowid
        if commit:
            conn.commit()
        return result, last_id
    except Error:
        if conn and commit:
            conn.rollback()
        raise
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None:
            conn.close()


def test_db_connection():
    """Checks MySQL server connectivity and returns diagnostics."""
    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT VERSION() AS mysql_version, DATABASE() AS database_name, @@hostname AS host, @@port AS port"
        )
        info = cursor.fetchone() or {}
        return {
            "status": "connected",
            "mysql_version": info.get("mysql_version"),
            "database": info.get("database_name"),
            "host": info.get("host"),
            "port": info.get("port"),
        }
    except Exception as exc:
        return {
            "status": "disconnected",
            "error": str(exc),
        }
    finally:
        if cursor is not None:
            cursor.close()
        if conn is not None:
            conn.close()
