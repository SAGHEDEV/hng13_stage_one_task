import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CreateStringDto } from './create-string.dto';
import { StringsService } from './strings.service';

@Controller('strings')
export class StringsController {
  constructor(private readonly profileService: StringsService) {}

  @Post()
  create(@Body() createStringDto: CreateStringDto) {
    return this.profileService.analyzeStringValues(createStringDto);
  }

  @Get()
  getAll(@Query() query: any) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
    return this.profileService.getAllStrings(query);
  }

  @Get('/filter-by-natural-language')
  getWithNaturalLangFiter(@Query() query: any) {
    const generated_query = this.profileService.parseNaturalLanguageQuery(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
      query.query,
    );
    return this.profileService.getAllStrings(generated_query.parsed_filters);
  }

  @Get(':value')
  getSingleString(@Param('value') value: string) {
    return this.profileService.getStringByValue(value);
  }

  @Delete(':value')
  @HttpCode(204)
  deleteString(@Param('value') value: string) {
    this.profileService.deleteStringFromList(value);
  }
}
