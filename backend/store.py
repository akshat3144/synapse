"""Data store for Synapse — delegates to Supabase-backed implementation.

Import `store` from this module as before; nothing else needs to change.
"""

from store_supabase import DataStore, store  # noqa: F401

__all__ = ["DataStore", "store"]
