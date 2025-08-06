import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Influencer } from '@/models/Influencer';

export async function GET(request) {
  try {
    await connectDB();
    
    // Get query param for the influencer ID to debug
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing influencer ID',
          usage: 'Add ?id=influencerId to the request'
        },
        { status: 400 }
      );
    }
    
    // Fetch the influencer
    const influencer = await Influencer.findById(id);
    
    if (!influencer) {
      return NextResponse.json(
        { success: false, error: 'Influencer not found' },
        { status: 404 }
      );
    }
    
    // Return specific debug info about deals
    return NextResponse.json({ 
      success: true, 
      data: {
        name: influencer.name,
        dealStructure: influencer.dealStructure || [],
        dealTypes: influencer.dealStructure?.map(deal => deal.dealType) || [],
        hasPerViewDeals: influencer.dealStructure?.some(deal => deal.dealType === 'per-view') || false,
        perViewDeals: influencer.dealStructure?.filter(deal => deal.dealType === 'per-view') || [],
        fixedDeals: influencer.dealStructure?.filter(deal => deal.dealType === 'fixed' || !deal.dealType) || []
      } 
    });
    
  } catch (error) {
    console.error('Error in debug API:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    await connectDB();
    const data = await request.json();
    const { id, dealType } = data;
    
    if (!id) {
      return NextResponse.json({ success: false, error: 'Missing influencer ID' }, { status: 400 });
    }
    
    // If we have a dealIndex, modify just that deal
    if (data.dealIndex !== undefined) {
      const influencer = await Influencer.findById(id);
      if (!influencer) {
        return NextResponse.json({ success: false, error: 'Influencer not found' }, { status: 404 });
      }
      
      // Make sure the deal exists
      if (!influencer.dealStructure || !influencer.dealStructure[data.dealIndex]) {
        return NextResponse.json({ success: false, error: 'Deal not found' }, { status: 404 });
      }
      
      // Update just that deal's type
      influencer.dealStructure[data.dealIndex].dealType = dealType || 'fixed';
      await influencer.save();
      
      return NextResponse.json({ 
        success: true, 
        message: `Updated deal #${data.dealIndex} to type: ${dealType || 'fixed'}`,
        deal: influencer.dealStructure[data.dealIndex]
      });
    }
    
    // Otherwise fix all deals
    const result = await Influencer.updateOne(
      { _id: id },
      { 
        $set: { 
          'dealStructure.$[].dealType': dealType || 'fixed'
        }
      }
    );
    
    return NextResponse.json({ 
      success: true, 
      message: `Updated all deals to type: ${dealType || 'fixed'}`,
      result
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
