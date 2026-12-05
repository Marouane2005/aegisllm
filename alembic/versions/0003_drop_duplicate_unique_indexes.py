"""drop duplicate unique constraints

0001 declared `unique=True` on columns that also got a unique index, so
users.email, api_keys.key_hash and audit_logs.request_id each carried two
identical btrees. Every audit insert paid for both. The unique indexes stay;
the implicit `<table>_<column>_key` constraints go.

audit_payloads.audit_log_id had the reverse: a unique constraint plus a plain
index. It becomes a single unique index, matching the model.

Revision ID: 0003_drop_duplicate_unique
Revises: 0002_payload_access_logs
"""

from alembic import op

revision = "0003_drop_duplicate_unique"
down_revision = "0002_payload_access_logs"
branch_labels = None
depends_on = None

_DUPLICATES = [
    ("users", "users_email_key", "email"),
    ("api_keys", "api_keys_key_hash_key", "key_hash"),
    ("audit_logs", "audit_logs_request_id_key", "request_id"),
]


def upgrade() -> None:
    for table, constraint, _column in _DUPLICATES:
        op.drop_constraint(constraint, table, type_="unique")

    op.drop_index("ix_audit_payloads_audit_log_id", table_name="audit_payloads")
    op.create_index("ix_audit_payloads_audit_log_id", "audit_payloads", ["audit_log_id"], unique=True)
    op.drop_constraint("audit_payloads_audit_log_id_key", "audit_payloads", type_="unique")


def downgrade() -> None:
    op.create_unique_constraint("audit_payloads_audit_log_id_key", "audit_payloads", ["audit_log_id"])
    op.drop_index("ix_audit_payloads_audit_log_id", table_name="audit_payloads")
    op.create_index("ix_audit_payloads_audit_log_id", "audit_payloads", ["audit_log_id"])

    for table, constraint, column in _DUPLICATES:
        op.create_unique_constraint(constraint, table, [column])
