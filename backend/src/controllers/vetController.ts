import { Request, Response, NextFunction } from "express";
import * as vetService from "../services/vetService";
import { AuthenticatedRequest } from "../types";
import type { VetSearchQuery } from "../schemas/vetSchemas";

export async function onboard(req: Request, res: Response, next: NextFunction) {
  try {
    const authReq = req as AuthenticatedRequest;
    const result = await vetService.onboard(authReq.user.userId, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

// Search and profile pages are open to anyone, so licence details and personal contacts stay out.
function toPublicVet({ licenseNumber, licenseDocUrl, user, ...vet }: Awaited<ReturnType<typeof vetService.getById>>) {
  return { ...vet, user: { id: user.id, name: user.name } };
}

export async function search(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await vetService.search(req.query as unknown as VetSearchQuery);
    res.status(200).json({ success: true, data: { ...result, vets: result.vets.map(toPublicVet) } });
  } catch (error) {
    next(error);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await vetService.getById(req.params.id as string);
    res.status(200).json({ success: true, data: toPublicVet(result) });
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const authReq = req as AuthenticatedRequest;
    const result = await vetService.update(
      req.params.id as string,
      authReq.user.userId,
      req.body,
    );
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getMyProfile(req: Request, res: Response, next: NextFunction) {
  try {
    const authReq = req as AuthenticatedRequest;
    const result = await vetService.getByUserId(authReq.user.userId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getPatients(req: Request, res: Response, next: NextFunction) {
  try {
    const authReq = req as AuthenticatedRequest;
    const result = await vetService.getPatients(authReq.user.userId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function getPatientDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const authReq = req as AuthenticatedRequest;
    const result = await vetService.getPatientDetail(authReq.user.userId, req.params.petId as string);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function updateSchedule(req: Request, res: Response, next: NextFunction) {
  try {
    const authReq = req as AuthenticatedRequest;
    const result = await vetService.updateSchedule(authReq.user.userId, req.body.schedule);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
