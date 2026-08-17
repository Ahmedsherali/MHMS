export function calculateTotals({
  packageType,
  guestCount,
  isAC,
  discountPercent,
  hallOnlyBasePrice,
  acSurchargePerHead,
  menuPackagePrice,
}) {
  try {
    const guests = Number(guestCount) || 0;
    const discount = Number(discountPercent) || 0;

    let perHead = Number(hallOnlyBasePrice) || 500;
    if (packageType === 'HALL_WITH_CATERING') {
      perHead = Number(menuPackagePrice) || 0;
    }

    const acSurcharge = isAC ? Number(acSurchargePerHead) || 100 : 0;
    const ratePerHead = perHead + acSurcharge;
    const estimatedTotal = Math.round(ratePerHead * guests * 100) / 100;
    const discountAmount = Math.round(estimatedTotal * (discount / 100) * 100) / 100;
    const finalTotal = Math.round((estimatedTotal - discountAmount) * 100) / 100;

    return { perHead, acSurcharge, ratePerHead, estimatedTotal, discountAmount, finalTotal };
  } catch (error) {
    console.error('calculateTotals error:', error);
    return { perHead: 0, acSurcharge: 0, ratePerHead: 0, estimatedTotal: 0, discountAmount: 0, finalTotal: 0 };
  }
}
