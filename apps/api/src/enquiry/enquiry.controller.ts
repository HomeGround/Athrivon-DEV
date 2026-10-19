import { Body, Controller, Post } from "@nestjs/common";
import { EnquiryService } from "./enquiry.service";
import { CreateProgramEnquiryDto } from "./dto/create-program-enquiry.dto";

// Public — no auth required. Submitted anonymously from the landing page's
// Program Enquiry form, so there's no signed-in user to attach this to.
@Controller("enquiries")
export class EnquiryController {
  constructor(private readonly service: EnquiryService) {}

  @Post()
  create(@Body() body: CreateProgramEnquiryDto) {
    return this.service.create(body);
  }
}
