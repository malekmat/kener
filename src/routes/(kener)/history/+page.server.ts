import { error } from "@sveltejs/kit";
import type { PageServerLoad } from "./$types";
import db from "$lib/server/db/db.js";
import { GetMonitorsParsed } from "$lib/server/controllers/monitorsController.js";
import type { GroupMonitorTypeData } from "$lib/server/types/monitor.js";

export const load: PageServerLoad = async ({ parent }) => {
  const home = await db.getPageByPath("");
  if (!home || (home.is_admin_only === "YES" && !(await parent()).loggedInUser)) {
    throw error(404, "Page Not Found");
  }

  const assignments = await db.getPublicPageMonitorTags();
  const homeTags = new Set(assignments.filter((row) => row.page_id === home.id).map((row) => row.monitor_tag));
  const monitors: { tag: string; name: string }[] = [];
  const visited = new Set(assignments.map((row) => row.monitor_tag));
  let tags = [...visited];
  while (tags.length) {
    const batch = await GetMonitorsParsed({ tags, status: "ACTIVE", is_hidden: "NO" });
    tags = [];
    for (const monitor of batch) {
      monitors.push({ tag: monitor.tag, name: monitor.name });
      if (monitor.monitor_type !== "GROUP") continue;
      const members = (monitor.type_data as GroupMonitorTypeData)?.monitors;
      if (!Array.isArray(members)) continue;
      for (const { tag } of members) {
        if (!tag || visited.has(tag)) continue;
        visited.add(tag);
        tags.push(tag);
      }
    }
  }

  const preferredTags = ["maestro-all", "osd-main", "vpc-main", "artifacts-manager"];
  const available = new Set(monitors.map(({ tag }) => tag));
  const defaultTags = preferredTags.every((tag) => available.has(tag))
    ? preferredTags
    : monitors.filter(({ tag }) => homeTags.has(tag)).slice(0, 3).map(({ tag }) => tag);

  return { monitors, defaultTags };
};