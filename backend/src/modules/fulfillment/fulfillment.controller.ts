import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../identity/guards/jwt-auth.guard';
import { RolesGuard } from '../identity/guards/roles.guard';
import { Roles, STAFF_ROLES } from '../identity/guards/roles.decorator';
import { FulfillmentService } from './fulfillment.service';

interface ConfirmDeliveryDto {
  workOrderId: string;
  signedByName: string;
  signatureImageUrl?: string;
  satisfactionAnswers?: Record<string, string | number | boolean>;
  remarks?: string;
}

interface SubmitRatingDto {
  workOrderId: string;
  score: number;
  comment?: string;
}

@ApiTags('fulfillment')
@Controller('fulfillment')
export class FulfillmentController {
  constructor(private readonly fulfillmentService: FulfillmentService) {}

  @Post('delivery-confirmations')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(...STAFF_ROLES)
  confirmDelivery(@Body() dto: ConfirmDeliveryDto) {
    return this.fulfillmentService.confirmDelivery(dto);
  }

  /** Public: end customers rate a delivery from the tracking page without an account. */
  @Post('ratings')
  submitRating(@Body() dto: SubmitRatingDto) {
    return this.fulfillmentService.submitRating(dto);
  }
}
