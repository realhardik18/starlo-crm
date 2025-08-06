import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import { Influencer } from '@/models/Influencer';
import { ObjectId } from 'mongodb';

export async function GET(request, context) {
  try {
    // In Next.js App Router, params is passed in the context object
    // We need to properly access it
    const id = context.params.id;
    
    // Validate the ID
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid influencer ID' },
        { status: 400 }
      );
    }

    await connectDB();
    
    const influencer = await Influencer.findById(id);
    
    if (!influencer) {
      return NextResponse.json(
        { success: false, error: 'Influencer not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true, data: influencer });
  } catch (error) {
    console.error('Error fetching influencer by ID:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    // In Next.js App Router, params is passed in the context object
    // We need to properly access it
    const id = context.params.id;
    
    // Validate the ID
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, error: 'Invalid influencer ID' },
        { status: 400 }
      );
    }
    
    await connectDB();
    
    const data = await request.json();
    
    // Update the influencer
    const updatedInfluencer = await Influencer.findByIdAndUpdate(
      id, 
      { $set: data },
      { new: true, runValidators: true }
    );
    
    if (!updatedInfluencer) {
      return NextResponse.json(
        { success: false, error: 'Influencer not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ success: true, data: updatedInfluencer });
  } catch (error) {
    console.error('Error updating influencer:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
