import type { PlotData } from '../types';

export interface CostBreakdown {
  areaSqFt: number;
  baseRate: number;
  baseCost: number;
  plcPercent: number;
  plcLabel: string;
  plcCost: number;
  subtotal: number;
  stampDutyPercent: number;
  stampDutyCost: number;
  registrationPercent: number;
  registrationCost: number;
  cessPercent: number;
  cessCost: number;
  govtChargesTotal: number;
  totalEstimate: number;
}

export function calculatePlotCost(plot: PlotData, baseRate: number): CostBreakdown {
  const baseCost = plot.areaSqFt * baseRate;

  let plcPercent = 0;
  let plcLabel = 'Standard Plot (0%)';
  if (plot.isCorner && plot.facing === 'East') {
    plcPercent = 7;
    plcLabel = 'Corner + East Facing (+7%)';
  } else if (plot.isCorner) {
    plcPercent = 5;
    plcLabel = 'Corner Plot (+5%)';
  } else if (plot.facing === 'East') {
    plcPercent = 3;
    plcLabel = 'East Facing Vastu (+3%)';
  }

  const plcCost = Math.round((baseCost * plcPercent) / 100);
  const subtotal = baseCost + plcCost;

  // Approximate Karnataka Stamp Duty & Registration = 6.6% total (5.0% stamp + 1.0% reg + 0.6% cess/surcharge)
  const stampDutyPercent = 5.0;
  const registrationPercent = 1.0;
  const cessPercent = 0.6;

  const stampDutyCost = Math.round((subtotal * stampDutyPercent) / 100);
  const registrationCost = Math.round((subtotal * registrationPercent) / 100);
  const cessCost = Math.round((subtotal * cessPercent) / 100);
  const govtChargesTotal = stampDutyCost + registrationCost + cessCost;

  return {
    areaSqFt: plot.areaSqFt,
    baseRate,
    baseCost,
    plcPercent,
    plcLabel,
    plcCost,
    subtotal,
    stampDutyPercent,
    stampDutyCost,
    registrationPercent,
    registrationCost,
    cessPercent,
    cessCost,
    govtChargesTotal,
    totalEstimate: subtotal + govtChargesTotal,
  };
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatLakhs(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatINR(amount);
}

export function calculateEmi(principal: number, annualRatePct: number, years: number) {
  const months = Math.max(1, years * 12);
  const r = annualRatePct / 12 / 100;
  if (r === 0) {
    return {
      monthlyEmi: principal / months,
      totalPayable: principal,
      totalInterest: 0,
      months,
    };
  }
  const factor = Math.pow(1 + r, months);
  const monthlyEmi = (principal * r * factor) / (factor - 1);
  const totalPayable = monthlyEmi * months;
  return {
    monthlyEmi: Math.round(monthlyEmi),
    totalPayable: Math.round(totalPayable),
    totalInterest: Math.round(totalPayable - principal),
    months,
  };
}

export function generatePassCode(cityCode = 'BDR'): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${cityCode}-${num}`;
}
