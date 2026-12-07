import mongoose from "mongoose";
import { toPlanDto, toPlanListDto } from "./admin-plan.dto.js";
import {
  create,
  findAll,
  findById,
  updateById,
} from "./admin-plan.repository.js";
import {
  createRevision,
  findAdminName,
  findRevisionsByPlan,
} from "./admin-plan-revision.repository.js";

const httpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const assertId = (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw httpError(400, "Invalid plan id");
  }
};

const getAllPlans = async () => {
  const plans = await findAll();
  return toPlanListDto(plans);
};

const getPlanById = async (id) => {
  assertId(id);

  const plan = await findById(id);

  if (!plan) {
    throw httpError(404, "Plan not found");
  }

  return toPlanDto(plan);
};

const createPlan = async (data) => {
  const existing = await findAll();
  if (existing.length > 0) {
    throw httpError(409, "Only one plan can be created. Update the existing plan instead.");
  }

  delete data.isActive;
  delete data.status;

  const plan = await create(data);
  return toPlanDto(plan);
};

const TRACKED_FIELDS = [
  "schemeName",
  "planType",
  "minimumInvestmentAmount",
  "payout",
  "monthlyInterest",
  "monthlyInterestDate",
  "preClosureRule",
];

const diffSummary = (before, after) => {
  const changes = [];
  TRACKED_FIELDS.forEach((field) => {
    const prev = before?.[field];
    const next = after?.[field];
    const prevStr = prev instanceof Date ? prev.toISOString().slice(0, 10) : String(prev ?? "");
    const nextStr = next instanceof Date ? next.toISOString().slice(0, 10) : String(next ?? "");
    if (prevStr !== nextStr) changes.push(`${field}: ${prevStr || "—"} → ${nextStr || "—"}`);
  });

  const prevRules = JSON.stringify(before?.planRules || []);
  const nextRules = JSON.stringify(after?.planRules || []);
  if (prevRules !== nextRules) changes.push("planRules updated");

  return changes;
};

const updatePlan = async (id, data, admin) => {
  assertId(id);

  delete data.isActive;
  delete data.status;

  // Snapshot the current doc for history before mutating
  const previous = await findById(id);
  if (!previous) {
    throw httpError(404, "Plan not found");
  }

  const plan = await updateById(id, data);

  const changeSummary = diffSummary(previous.toObject(), plan.toObject());
  if (changeSummary.length > 0) {
    const adminId = admin?.id || admin?._id || admin?.adminId || null;
    await createRevision({
      planId: plan._id,
      version: (previous.version || 0) + 1,
      snapshot: previous.toObject(),
      changeSummary,
      changedBy: mongoose.Types.ObjectId.isValid(adminId) ? adminId : null,
      changedByName: await findAdminName(adminId),
    });
  }

  return toPlanDto(plan);
};

const getPlanHistory = async (id) => {
  assertId(id);

  const plan = await findById(id);
  if (!plan) {
    throw httpError(404, "Plan not found");
  }

  const revisions = await findRevisionsByPlan(plan._id);
  return revisions.map((rev) => ({
    id: rev._id,
    version: rev.version,
    changeSummary: rev.changeSummary || [],
    changedByName: rev.changedByName || "Unknown admin",
    changedAt: rev.createdAt,
    snapshot: rev.snapshot,
  }));
};

export { getAllPlans, getPlanById, createPlan, updatePlan, getPlanHistory };
