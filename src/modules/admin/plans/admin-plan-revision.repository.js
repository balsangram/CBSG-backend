import mongoose from "mongoose";
import PlanRevision from "../../../model/planRevision.model.js";
import Admin from "../../../model/admin.model.js";

const findRevisionsByPlan = (planId) =>
  PlanRevision.find({ planId }).sort({ version: -1 });

const createRevision = (data) => PlanRevision.create(data);

const findAdminName = async (adminId) => {
  if (!adminId || !mongoose.Types.ObjectId.isValid(adminId)) return "";
  const admin = await Admin.findById(adminId).select("name email");
  return admin?.name || admin?.email || "";
};

export { findRevisionsByPlan, createRevision, findAdminName };
