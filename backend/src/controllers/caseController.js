import { asyncHandler } from "../utils/asyncHandler.js";
import * as cases from "../services/caseService.js";

export const list = asyncHandler(async (req, res) => res.json(await cases.listCasesFor(req.user)));
export const get = asyncHandler(async (req, res) => res.json(await cases.getCaseFor(req.user, req.params.id)));
export const addUpdate = asyncHandler(async (req, res) => res.status(201).json(await cases.addUpdate(req.user, req.params.id, req.body, req.ip)));
export const addNote = asyncHandler(async (req, res) => res.status(201).json(await cases.addNote(req.user, req.params.id, req.body.body, req.ip)));
export const setStatus = asyncHandler(async (req, res) => res.json(await cases.setStatus(req.user, req.params.id, req.body.status, req.ip)));
