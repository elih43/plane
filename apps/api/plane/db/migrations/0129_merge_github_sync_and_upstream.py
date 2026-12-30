from django.db import migrations


class Migration(migrations.Migration):
    """Join the fork's GitHub sync migration with upstream's 0123-0128."""

    dependencies = [
        ("db", "0123_githubsyncstatemapping"),
        ("db", "0128_profile_comment_submit_shortcut"),
    ]

    operations = []
