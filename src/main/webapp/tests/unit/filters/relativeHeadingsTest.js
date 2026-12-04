describe("filter: relativeHeadings", function () {
  var filter;

  beforeEach(function () {
    module("core");
    module("vireo");

    inject(function (_$filter_) {
      filter = _$filter_("relativeHeadings");
    });
  });

  describe("Is the filter", function () {
    it("defined", function () {
      expect(filter).toBeDefined();
    });
  });

  describe("Does the filter", function () {
    it("return non-heading input unchanged", function () {
      expect(filter(undefined, 2)).toBeUndefined();
      expect(filter(null, 2)).toBeNull();
      expect(filter("", 2)).toEqual("");
      expect(filter("<p>No headings</p>", 2)).toEqual("<p>No headings</p>");
      expect(filter("<header>Not a heading</header>", 2)).toEqual("<header>Not a heading</header>");
    });

    it("return input unchanged for an invalid level", function () {
      expect(filter("<h4>Title</h4>", undefined)).toEqual("<h4>Title</h4>");
      expect(filter("<h4>Title</h4>", 0)).toEqual("<h4>Title</h4>");
      expect(filter("<h4>Title</h4>", 7)).toEqual("<h4>Title</h4>");
    });

    it("return input unchanged when the top heading is already at the level", function () {
      expect(filter("<h2>Title</h2><h3>Sub</h3>", 2)).toEqual("<h2>Title</h2><h3>Sub</h3>");
    });

    it("promote a deep heading and keep its original look", function () {
      expect(filter("<h4>Instructions:</h4><p>Text</p>", 2))
        .toEqual('<h2 class="h4">Instructions:</h2><p>Text</p>');
    });

    it("demote an h1 and keep its original look", function () {
      expect(filter("<h1>Welcome</h1>", 2)).toEqual('<h2 class="h1">Welcome</h2>');
    });

    it("keep the relative structure of nested headings", function () {
      expect(filter("<h3>A</h3><h5>B</h5><h4>C</h4>", 2))
        .toEqual('<h2 class="h3">A</h2><h4 class="h5">B</h4><h3 class="h4">C</h3>');
    });

    it("keep existing attributes, classes and content", function () {
      expect(filter('<h4 id="x" class="title">A <em>b</em></h4>', 2))
        .toEqual('<h2 id="x" class="title h4">A <em>b</em></h2>');
    });

    it("not override an existing size class", function () {
      expect(filter('<h4 class="h3">Read only</h4>', 2)).toEqual('<h2 class="h3">Read only</h2>');
    });

    it("clamp shifted levels to h6", function () {
      expect(filter("<h1>A</h1><h6>B</h6>", 2)).toEqual('<h2 class="h1">A</h2><h6 class="h6">B</h6>');
    });

    it("return the same result for repeated input", function () {
      var first = filter("<h4>Instructions:</h4>", 2);
      expect(filter("<h4>Instructions:</h4>", 2)).toBe(first);
      expect(filter("<h4>Instructions:</h4>", 3)).toEqual('<h3 class="h4">Instructions:</h3>');
    });

    it("handle several values alternating", function () {
      var a = "<h4>A</h4>", b = "<h1>B</h1>";
      expect(filter(a, 2)).toEqual('<h2 class="h4">A</h2>');
      expect(filter(b, 2)).toEqual('<h2 class="h1">B</h2>');
      expect(filter(a, 2)).toEqual('<h2 class="h4">A</h2>');
      expect(filter(a, 4)).toEqual('<h4>A</h4>');
    });

    it("work through the trusted filter", function () {
      inject(function (_$filter_, _$sce_) {
        var trusted = _$filter_("trusted")(filter("<h4>License</h4>", 2));
        expect(_$sce_.getTrustedHtml(trusted)).toEqual('<h2 class="h4">License</h2>');
      });
    });
  });
});
