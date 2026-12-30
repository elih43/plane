from django.db import migrations

# This fork's database was first created by another Plane edition, which already added
# profiles.comment_submit_shortcut as a nullable column. Upstream's 0128 adds the same
# column and would fail, so move the old one aside first. Does nothing elsewhere.
SET_ASIDE = """
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'profiles' AND column_name = 'comment_submit_shortcut'
    ) THEN
        ALTER TABLE profiles RENAME COLUMN comment_submit_shortcut TO comment_submit_shortcut_old;
    END IF;
END $$;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("db", "0127_clear_workspace_invitation_message"),
    ]

    run_before = [
        ("db", "0128_profile_comment_submit_shortcut"),
    ]

    operations = [
        migrations.RunSQL(SET_ASIDE, migrations.RunSQL.noop),
    ]
