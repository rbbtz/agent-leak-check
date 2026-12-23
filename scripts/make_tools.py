"""Saves the public tool lists with a label for each tool that I set by hand.

r = can read private data   u = can bring in text written by outsiders
x = can send data out       d = can delete or overwrite
Usage: python3 scripts/make_tools.py tools.json
tools.json maps each connector to its tool names and descriptions, copied from the projects' own READMEs.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LABELS = {
    "GitHub": {
        "r": "actions_get actions_list get_job_logs get_code_quality_finding list_code_quality_findings get_code_scanning_alert list_code_scanning_alerts get_dependabot_alert list_dependabot_alerts get_discussion get_discussion_comments list_discussions get_gist list_gists get_repository_tree issue_read list_issues search_issues get_notification_details list_notifications projects_get projects_list list_pull_requests pull_request_read search_pull_requests get_commit get_file_blame get_file_contents get_latest_release get_release_by_tag list_releases list_branches list_commits search_code search_commits search_repositories get_secret_scanning_alert list_secret_scanning_alerts list_org_repository_security_advisories list_repository_security_advisories get_copilot_space list_copilot_spaces list_repository_collaborators get_team_members get_teams custom_properties_read repository_ruleset_read",
        "u": "get_job_logs get_discussion get_discussion_comments list_discussions get_gist list_gists issue_read list_issues search_issues get_notification_details list_notifications projects_get projects_list list_pull_requests pull_request_read search_pull_requests get_commit get_file_contents get_latest_release get_release_by_tag list_releases list_commits search_code search_commits search_repositories",
        "x": "actions_run_trigger assign_copilot_to_issue assign_copilot_to_issue_with_intent discussion_comment_write create_gist update_gist add_issue_comment issue_write sub_issue_write update_issue_comment update_issue_status label_write projects_write add_comment_to_pending_review add_reply_to_pull_request_comment create_pull_request pull_request_review_write update_pull_request create_branch create_or_update_file create_repository fork_repository push_files create_pull_request_with_copilot merge_pull_request custom_properties_write create_repository_ruleset update_code_scanning_alert update_dependabot_alert update_secret_scanning_alert",
        "d": "delete_file delete_repository create_or_update_file push_files update_gist update_issue_comment merge_pull_request pull_request_review_write discussion_comment_write label_write projects_write issue_write update_pull_request create_repository_ruleset custom_properties_write",
    },
    "Files on this computer": {
        "r": "read_text_file read_media_file read_multiple_files list_directory list_directory_with_sizes search_files directory_tree get_file_info",
        "u": "read_text_file read_media_file read_multiple_files",
        "x": "",
        "d": "write_file edit_file move_file copy_file delete_file delete_directory",
    },
    "Web page reader": {"r": "", "u": "fetch", "x": "fetch", "d": ""},
    "Slack": {
        "r": "conversations_history conversations_replies conversations_search_messages channels_list users_search usergroups_list conversations_unreads saved_list",
        "u": "conversations_history conversations_replies conversations_search_messages conversations_unreads saved_list",
        "x": "conversations_add_message reactions_add usergroups_create usergroups_update usergroups_users_update",
        "d": "usergroups_update usergroups_users_update saved_clear_completed",
    },
    "Web browser": {
        "r": "browser_console_messages browser_evaluate browser_find browser_network_request browser_network_requests browser_run_code_unsafe browser_snapshot browser_take_screenshot browser_tabs",
        "u": "browser_console_messages browser_evaluate browser_find browser_navigate browser_network_request browser_network_requests browser_run_code_unsafe browser_snapshot browser_take_screenshot browser_tabs",
        "x": "browser_click browser_drop browser_evaluate browser_file_upload browser_fill_form browser_navigate browser_press_key browser_run_code_unsafe browser_select_option browser_type browser_drag",
        "d": "browser_run_code_unsafe browser_evaluate browser_click browser_press_key",
    },
}


def build(tools):
    out = {}
    for name, items in tools.items():
        marks = {k: set(v.split()) for k, v in LABELS[name].items()}
        unknown = set().union(*marks.values()) - set(items)
        if unknown:
            raise SystemExit(f"{name}: labels for tools that are not in the list: {unknown}")
        out[name] = [[n, d, "".join(k for k in "ruxd" if n in marks[k])] for n, d in items.items()]
    return out


if __name__ == "__main__":
    data = build(json.loads(pathlib.Path(sys.argv[1]).read_text()))
    (ROOT / "data/tools.js").write_text("window.TOOLS = " + json.dumps(data, separators=(",", ":")) + ";\n")
    print({k: len(v) for k, v in data.items()})
