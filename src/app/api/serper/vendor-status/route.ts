import { NextRequest, NextResponse } from 'next/server';
import { serperService, VendorStatusQuery } from '@/lib/serper-service';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, address, location } = body as VendorStatusQuery;

    if (!name) {
      return NextResponse.json(
        { error: 'Vendor name is required' },
        { status: 400 }
      );
    }

    const vendorStatus = await serperService.getVendorStatus({
      name,
      address,
      location,
    });

    return NextResponse.json({
      success: true,
      data: vendorStatus,
    });

  } catch (error) {
    console.error('Vendor status API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch vendor status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const name = searchParams.get('name');
  const address = searchParams.get('address');
  const lat = searchParams.get('lat');
  const lng = searchParams.get('lng');

  if (!name) {
    return NextResponse.json(
      { error: 'Vendor name is required' },
      { status: 400 }
    );
  }

  try {
    const location = lat && lng ? {
      lat: parseFloat(lat),
      lng: parseFloat(lng),
    } : undefined;

    const vendorStatus = await serperService.getVendorStatus({
      name,
      address: address || undefined,
      location,
    });

    return NextResponse.json({
      success: true,
      data: vendorStatus,
    });

  } catch (error) {
    console.error('Vendor status API error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch vendor status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}