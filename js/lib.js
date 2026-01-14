/* ==========================================================================
  UTILITY FUNCTIONS
  ========================================================================== */

var Utils = {  
  /**
   * Normalize element to jQuery object
   * Accepts: string selector, jQuery object, or DOM element
   * @param {string|jQuery|HTMLElement} element - Element to normalize
   * @returns {jQuery} jQuery object
   */
  toElement: function(element)
  {
    if(!element) return null;
    if(typeof element === 'string') return $(element);
    if(element instanceof jQuery) return element;
    if(element && element.nodeType) return $(element);
    return null;
  },

  /**
   * Normalize rendered content (string, jQuery, or null)
   * Used for renderContent callbacks
   * @param {string|jQuery|*} rendered - Rendered content
   * @returns {jQuery|null} jQuery object or null
   */
  normalizeRendered: function(rendered)
  {
    if(rendered === null || rendered === undefined) return null;
    if(typeof rendered === 'string') return $(rendered);
    if(rendered instanceof jQuery) return rendered;
    return null;
  },

  /**
   * Convert CSS value to pixels
   * @param {string|number|null} value - CSS value to convert
   * @param {HTMLElement} element - Element to get computed style from
   * @param {string} cssVariable - CSS variable name to read from element
   * @param {number} defaultValue - Default value if conversion fails
   * @returns {number} Value in pixels
   */
  cssToPixels: function(value, element, cssVariable, defaultValue)
  {
    if(cssVariable && element)
    {
      var computedStyle = window.getComputedStyle(element);
      value = computedStyle.getPropertyValue(cssVariable) || value;
    }

    // Handle null/undefined/empty
    if(value === null || value === undefined || value === '')
    {
      return defaultValue !== undefined ? defaultValue : 0;
    }

    // If already a number, return as-is
    if(typeof value === 'number')
    {
      return value;
    }

    // Convert to string and trim
    var strValue = String(value).trim();

    // Extract numeric value and unit
    var match = strValue.match(/^(-?\d*\.?\d+)(.*)$/);
    if(!match)
    {
      return defaultValue !== undefined ? defaultValue : 0;
    }

    var numValue = parseFloat(match[1]);
    var unit = match[2].trim() || 'px';

    // Get root font size for rem calculations
    var rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

    // Convert based on unit
    switch(unit)
    {
      case 'px':
        return numValue;
      case 'rem':
        return numValue * rootFontSize;
      case 'em':
        var parentFontSize = element ? parseFloat(getComputedStyle(element).fontSize) : rootFontSize;
        return numValue * parentFontSize;
      case '%':
        if(element)
        {
          var parent = element.parentElement;
          if(parent)
          {
            var parentSize = parseFloat(getComputedStyle(parent).width);
            return (numValue / 100) * parentSize;
          }
        }
        return defaultValue !== undefined ? defaultValue : 0;
      case 'vh':
        return (numValue / 100) * window.innerHeight;
      case 'vw':
        return (numValue / 100) * window.innerWidth;
      case 'vmin':
        return (numValue / 100) * Math.min(window.innerHeight, window.innerWidth);
      case 'vmax':
        return (numValue / 100) * Math.max(window.innerHeight, window.innerWidth);
      default:
        return defaultValue !== undefined ? defaultValue : 0;
    }
  },

  /**
   * Check if click event is on action button area
   * @param {jQuery} element - Element to check
   * @param {Event} e - Click event
   * @param {boolean} overrideCheck - Override action-button class check
   * @returns {boolean} True if click is on action button
   */
  isActionButtonClick: function(element, e, overrideCheck)
  {
    // Only proceed if action button is visible
    if(!element.hasClass('action-button') && !overrideCheck)
      return false;

    // Get element dimensions and position
    var elementOffset = element.offset();
    var elementWidth = element.outerWidth();
    var elementHeight = element.outerHeight();
    var clickX = e.pageX - elementOffset.left;
    var clickY = e.pageY - elementOffset.top;

    // Get CSS values and convert to pixels
    var btnRight = Utils.cssToPixels(null, element[0], '--space-sm', 12);
    var btnSize = Utils.cssToPixels(null, element[0], '--action-button-size', 32);
    var btnTop = (elementHeight - btnSize) / 2; // Centered vertically

    // Check if click is in the button area (right side, centered vertically)
    var isInButtonArea = (
      clickX >= elementWidth - btnRight - btnSize &&
      clickX <= elementWidth - btnRight &&
      clickY >= btnTop &&
      clickY <= btnTop + btnSize
    );

    return isInButtonArea;
  },

  /**
   * Check if jQuery element is empty or invalid
   * @param {jQuery} element - Element to check
   * @returns {boolean} True if element is empty or invalid
   */
  isEmpty: function(element)
  {
    return !element || !element.length || element.length === 0;
  },

  /**
   * Find or create element within parent
   * @param {jQuery} parent - Parent element
   * @param {string} selector - Selector to find
   * @param {Function|jQuery|string} createFn - Function that returns element, jQuery object, or HTML string
   * @param {string} appendMethod - Method to append ('append', 'prepend', etc.)
   * @returns {jQuery} Found or created element
   */
  findOrCreate: function(parent, selector, createFn, appendMethod)
  {
    appendMethod = appendMethod || 'append';
    var el = parent.find(selector).first();
    if(Utils.isEmpty(el))
    {
      if(typeof createFn === 'function')
      {
        el = createFn();
      }
      else if(createFn instanceof jQuery)
      {
        el = createFn;
      }
      else if(typeof createFn === 'string')
      {
        el = $(createFn);
      }
      if(el && el.length)
      {
        parent[appendMethod](el);
      }
    }
    return el || $();
  },

  /**
   * Validate element has required classes
   * @param {jQuery} element - Element to validate
   * @param {string|string[]} classes - Required class(es)
   * @param {string} componentName - Component name for error message
   * @throws {Error} If validation fails
   */
  requireClasses: function(element, classes, componentName)
  {
    if(Utils.isEmpty(element))
    {
      throw new Error(componentName + ': Invalid element provided');
    }
    var classArray = Array.isArray(classes) ? classes : [classes];
    classArray.forEach(function(className)
    {
      if(!element.hasClass(className))
      {
        throw new Error(componentName + ': Element must have the "' + className + '" class');
      }
    });
  },

  /**
   * Validate element is of required type (tag name)
   * @param {jQuery} element - Element to validate
   * @param {string} tagName - Required tag name (e.g., 'div', 'button')
   * @param {string} componentName - Component name for error message
   * @throws {Error} If validation fails
   */
  requireType: function(element, tagName, componentName)
  {
    if(Utils.isEmpty(element))
    {
      throw new Error(componentName + ': Invalid element provided');
    }
    var elementTag = element[0] && element[0].tagName ? element[0].tagName.toLowerCase() : '';
    if(elementTag !== tagName.toLowerCase())
    {
      throw new Error(componentName + ': Element must be a <' + tagName + '>. Found: <' + elementTag + '>');
    }
  },

  /**
   * Check if value is a valid object (not array, not null)
   * @param {*} value - Value to check
   * @returns {boolean} True if valid object
   */
  isObject: function(value)
  {
    return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof jQuery);
  },

  /**
   * Call callback if it's a function
   * @param {*} callback - Callback to call
   * @param {*} context - Context (this) for callback
   * @param {...*} args - Arguments to pass to callback
   * @returns {*} Return value of callback or undefined
   */
  callEvent: function(elm, eventName, callback, context)
  {
    // Trigger jQuery event on element
    if(elm)
    {
      var $elm = elm.jquery ? elm : $(elm);
      var eventArgs = Array.prototype.slice.call(arguments, 4);
      $elm.trigger(eventName, eventArgs);
    }
    
    // Call callback function if provided
    if(typeof callback === 'function')
    {
      var callbackArgs = Array.prototype.slice.call(arguments, 4);
      return callback.apply(context || null, callbackArgs);
    }
  },

  /**
   * Set element value only if different from current value, then trigger change event
   * @param {jQuery} element - jQuery element to set value on
   * @param {*} value - New value to set
   * @returns {jQuery} The element for chaining
   */
  setValueIfDifferent: function(element, value)
  {
    if(Utils.isEmpty(element))
    {
      return element;
    }
    var currentVal = element.val() || '';
    var newVal = value || '';
    if(currentVal !== newVal)
    {
      element.val(newVal);
      element.trigger('change');
      return true;
    }
    return false;
  },

};

// Global labels for translation
var labels = {
  days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  dropdown:
  {
    placeholder: 'Select...',
    noOptions: 'No Options',
    loading: 'Loading...'
  },
  searchable:
  {
    noOptions: 'No Options',
    loading: 'Loading...'
  },
  timepicker:
  {
    selectHour: 'Select hour'
  },
  formValidation:
  {
    required: 'This field is required',
    pattern: 'This field does not match the required format',
    'pattern:email': 'Please enter a valid email address',
    'pattern:url': 'Please enter a valid URL',
    'pattern:phone': 'Please enter a valid phone number',
    'pattern:numeric': 'Please enter numbers only',
    'pattern:alphanumeric': 'Please enter letters and numbers only',
    minLength: 'This field must be at least {min} characters',
    maxLength: 'This field must be no more than {max} characters',
    min: 'Value must be at least {min}',
    max: 'Value must be no more than {max}',
    minEntries: 'Please select at least {min} item(s)',
    contains: 'This field must contain "{value}"',
    startsWith: 'This field must start with "{value}"',
    endsWith: 'This field must end with "{value}"',
    integer: 'This field must be a whole number',
    decimal: 'This field must be a decimal number',
    number: 'This field must be a number',
    minCount: 'Please select at least {count} item(s)',
    exactCount: 'Please select exactly {count} item(s)',
    maxCount: 'Please select no more than {count} item(s)',
    minDate: 'Date must be on or after {min}',
    maxDate: 'Date must be on or before {max}',
    minTime: 'Time must be at or after {min}',
    maxTime: 'Time must be at or before {max}',
    minDateTime: 'Date and time must be on or after {min}',
    maxDateTime: 'Date and time must be on or before {max}'
  }
};

// Global defaults for components
var defaults = {
  notification:
  {
    title: '',
    message: '',
    color: 'blue',
    icon: '',
    inverted: false,
    closable: true,
    timeout: 4000, // Auto-close timeout in milliseconds (0 = no auto-close)
    content: null, // Custom content element or jQuery object
    position: 'top-right', // 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left'
    closeOnEscape: true // Close notification when ESC key is pressed
  },
  modal:
  {
    title: '',
    message: '',
    color: null,
    icon: '',
    inverted: false,
    size: 'medium', // 'small' | 'medium' | 'large' | 'full'
    closable: true, // Show close button (if supported)
    closeOnBackdrop: true, // Close modal when clicking on backdrop
    closeOnEscape: true, // Close modal when ESC key is pressed
    backdrop: 'dimmer', // 'clear' | 'dimmer' | 'blur'
    content: null, // Custom content element or jQuery object
    actions: null // Array of { text, color, variant, type, onClick }
  },
  dropdown:
  {
    items: null, // Array of items or null to use HTML items
    loadItems: null, // Callback function(query, callback) for async loading
    createItem: null, // Custom function(item) to create item element
    renderContent: null, // Custom function(selectedItems, placeholder) to render content
    minQueryLength: 0, // Minimum query length to trigger search/load
    searchable: false, // Enable search functionality
    multiple: false, // Allow multiple selection
    clearable: false, // Show clear button when value is set
    placeholder: null, // Placeholder text
    separator: ','
  },
  searchable:
  {
    items: null, // Array of items or null to use HTML items
    loadItems: null, // Callback function(query, callback) for async loading
    createItem: null, // Custom function(item) to create item element
    renderContent: null, // Custom function(selectedItems, placeholder) to render content
    minQueryLength: 0, // Minimum query length to trigger search/load
    multiple: false, // Allow multiple selection
    clearable: false, // Show clear button when value is set
    placeholder: null, // Placeholder text
    separator: ','
  },
  datetimepicker:
  {
    step: null, // Step value for date/time input
    min: null, // Minimum date/time value
    max: null, // Maximum date/time value
    clearable: false // Show clear button when value is set
  },
  tabs:
  {
    initialIndex: -1, // Initial active tab index (-1 = no tab active)
    animated: true // Enable tab switching animations (can be overridden by .no-animation class)
  },
  accordion:
  {
    initialOpen: false, // Initially open state
    animated: true // Enable open/close animations (can be overridden by .no-animation class)
  },
  sidebar:
  {
    side: 'left', // 'left' | 'right'
    target: 'body', // Element selector or jQuery object to apply padding to
    fixed: false, // Whether sidebar takes up space (fixed layout)
    minWindowWidth: 1024, // Minimum screen width for fixed sidebar to take space
    backdrop: null // 'clear' | 'dimmer' | 'blur'
  },
  carousel:
  {
    initialIndex: 0, // Initial slide index
    autoPlay: false, // Auto-play carousel
    autoPlayInterval: 5000, // Auto-play interval in milliseconds
    loop: true, // Loop through slides
    showArrows: true, // Show navigation arrows
    showIndicators: true, // Show indicator dots
    transitionDuration: 300, // Transition duration in milliseconds
    direction: 'horizontal', // 'horizontal' | 'vertical' | null (check class first)
    indicatorsPosition: 'bottom', // 'top' | 'bottom' | 'left' | 'right' | null (check class first)
    onChange: null // Callback function(instance, currentIndex, previousIndex) called when slide changes
  },
  tooltip:
  {
    text: null, // Tooltip text (if null, uses data-tooltip or element title)
    position: 'top', // 'top' | 'bottom' | 'left' | 'right'
    hoverDelay: 500, // Minimum hover time in milliseconds before showing tooltip
    enabled: true, // Enable/disable tooltip
    html: false, // Allow HTML content in tooltip
    distance: 8, // Distance from element to tooltip in pixels
    offset: { x: 0, y: 0 }, // Additional offset (x, y) in pixels
    color: null, // Tooltip color class (primary, blue, green, red, yellow, gray, etc.)
    onShow: null, // Callback function(instance) called when tooltip is shown
    onHide: null // Callback function(instance) called when tooltip is hidden
  }
};

/* ==========================================================================
    GLOBAL EVENT HANDLERS
    ========================================================================== */
$(document).ready(function()
{

  /* ==========================================================================
    BACKDROP SYSTEM (completely separate from modals/sidebars)
    ========================================================================== */

  var BackdropManager = {
    _constants : {
      BACKDROP_Z_INDEX_BASE: 999
    },
    _backdropCounter: 0, // Counter for all backdrops to ensure proper z-index stacking
    // Create and show a backdrop instance (always creates, never returns null)
    show: function(options)
    {
      options = options || {};
      var backdropType = options.backdrop || 'clear'; // 'clear', 'dimmer', or 'blur'
      var priority = options.priority || 'normal'; // 'sidebar' | 'normal'
      var zIndex = options.zIndex || null; // Optional explicit z-index
      var fullscreen = options.fullscreen !== undefined ? options.fullscreen : true; // Default to fullscreen for modals/sidebars
      var target = options.target || null; // Target element to append backdrop to (if not fullscreen)

      // Create new instance
      var instance = {
        closeOnClick: options.closeOnClick !== false,
        onClickToClose: options.onClickToClose || null,
        priority: priority,
        fullscreen: fullscreen,
        target: target
      };

      // Create backdrop element (standalone, completely separate from modal-overlay)
      instance.backdrop = $('<div>', {
        class: 'ui backdrop'
      });

      instance.backdrop.addClass(backdropType);

      // Add fullscreen class if needed
      if(fullscreen)
      {
        instance.backdrop.addClass('fullscreen');
      }

      // Set z-index based on counter if not explicitly provided
      if(zIndex === null)
      {
        // Increment backdrop counter for each new backdrop (any type)
        BackdropManager._backdropCounter++;
        zIndex = BackdropManager._constants.BACKDROP_Z_INDEX_BASE + BackdropManager._backdropCounter;
      }
      instance.backdrop.css('z-index', zIndex);
      
      // Store the z-index in the instance for reference
      instance.zIndex = zIndex;

      // Handle click to close
      if(instance.closeOnClick)
      {
        instance.backdrop.off('click.backdrop').on('click.backdrop', function(e)
        {
          if(!$(e.target).hasClass('ui') || !$(e.target).hasClass('backdrop'))
          {
            return;
          }
          
          e.preventDefault();
          if(typeof instance.onClickToClose === 'function')
          {
            instance.onClickToClose();
          }
        });
      }

      // Append to target or body
      var appendTarget = null;
      if(fullscreen)
      {
        appendTarget = $('body');
      }
      else if(target)
      {
        appendTarget = Utils.toElement(target);
        if(!appendTarget || appendTarget.length === 0)
        {
          appendTarget = $('body');
        }
        // Ensure target has position relative for absolute backdrop
        var position = appendTarget.css('position');
        if(position === 'static' || !position)
        {
          appendTarget.css('position', 'relative');
        }
      }
      else
      {
        appendTarget = $('body');
      }

      appendTarget.append(instance.backdrop);
      instance.backdrop.css('display', 'flex');
      instance.backdrop[0].offsetHeight;

      // Small enter animation
      if(window.requestAnimationFrame)
      {
        window.requestAnimationFrame(function()
        {
          instance.backdrop.addClass('active');
        });
      }
      else
      {
        instance.backdrop.addClass('active');
      }

      return instance;
    },

    // Hide and auto-remove a backdrop instance
    hide: function(instance)
    {
      if(!instance || !instance.backdrop) return;

      instance.backdrop.removeClass('active');

      // Auto-remove after animation completes
      setTimeout(function()
      {
        if(instance.backdrop && instance.backdrop.hasClass('active') === false)
        {
          instance.backdrop.detach();

          // Remove instance completely after a delay
          setTimeout(function()
          {
            if(instance.backdrop)
            {
              instance.backdrop.remove();
              // Decrement backdrop counter for any backdrop type
              if(BackdropManager._backdropCounter > 0)
              {
                BackdropManager._backdropCounter--;
              }
            }
          }, 100);
        }
      }, 500);
    }
  };

  // Make BackdropManager globally accessible
  window.BackdropManager = BackdropManager;

  /* ==========================================================================
      PURE CLEARABLE FIELD LOGIC
      ========================================================================== */
  $('.ui .input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable > input, .ui.input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable > input').each(function()
  {
    if($(this).val() !== '')
    {
      $(this).closest('.ui .input, .ui.input').addClass('clear');
    }
    else
    {
      $(this).closest('.ui .input, .ui.input').removeClass('clear');
    }

    $(this).on('input change', function()
    {
      if($(this).val() !== '')
      {
        $(this).closest('.ui .input, .ui.input').addClass('clear');
      }
      else
      {
        $(this).closest('.ui .input, .ui.input').removeClass('clear');
      }
    });
  });

  $(document).on('mousedown', '.ui .input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable.clear, .ui.input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable.clear', function(e)
  {
    if(Utils.isActionButtonClick($(this), e, true))
    {
      e.preventDefault();
      e.stopPropagation();
      $(this).closest('.ui .input, .ui.input').addClass('pressing');
    }
  });

  $(document).on('mouseup', '.ui .input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable.clear, .ui.input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable.clear', function(e)
  {
    if(Utils.isActionButtonClick($(this), e, true))
    {
      e.preventDefault();
      e.stopPropagation();
      $(this).closest('.ui .input, .ui.input').removeClass('pressing');
      Utils.setValueIfDifferent($(this).find('input'), '');
    }
  });

  $(document).on('mouseleave', '.ui .input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable.clear.pressing, .ui.input:not(.searchable):not(.dropdown):not(.datepicker):not(.timepicker):not(.datetimepicker):not(.spinner).clearable.clear.pressing', function(e)
  {
    $(this).closest('.ui .input, .ui.input').removeClass('pressing');
  });

  /* ==========================================================================
      SPINNER PLUGIN
      ========================================================================== */

  $(document).on('mousedown', '.ui .input.spinner, .ui.input.spinner', function(e)
  {
    var element = $(this);
    var input = element.find('input[type="number"]');

    if(input.length === 0) return;

    var elementOffset = element.offset();
    var elementWidth = element.outerWidth();
    var elementHeight = element.outerHeight();
    var clickX = e.pageX - elementOffset.left;
    var clickY = e.pageY - elementOffset.top;

    // Spinner button area (right side)
    var spinnerRight = Utils.cssToPixels(null, element[0], '--spinner-controls-right', 16);
    var spinnerBtnWidth = 28;
    var spinnerBtnHeight = 18;

    // Button positions from bottom
    var downBtnBottom = 6; // ::after (first button)
    var upBtnBottom = 26; // ::before (second button)

    // Check if click is in spinner button area
    if(clickX >= elementWidth - spinnerRight - spinnerBtnWidth &&
      clickX <= elementWidth - spinnerRight)
    {

      // Calculate Y positions from top (elementHeight - bottom position)
      var downBtnTop = elementHeight - downBtnBottom - spinnerBtnHeight;
      var downBtnBottomPos = elementHeight - downBtnBottom;
      var upBtnTop = elementHeight - upBtnBottom - spinnerBtnHeight;
      var upBtnBottomPos = elementHeight - upBtnBottom;

      // Check if click is in down button area
      if(clickY >= downBtnTop && clickY <= downBtnBottomPos)
      {
        e.preventDefault();
        e.stopPropagation();
        element.addClass('pressing-down');
      }
      // Check if click is in up button area
      else if(clickY >= upBtnTop && clickY <= upBtnBottomPos)
      {
        e.preventDefault();
        e.stopPropagation();
        element.addClass('pressing-up');
      }
    }
  });

  $(document).on('mouseup mouseleave', '.ui .input.spinner, .ui.input.spinner', function(e)
  {
    var element = $(this);
    var input = element.find('input[type="number"]');

    if(input.length === 0) return;

    var elementOffset = element.offset();
    var elementWidth = element.outerWidth();
    var elementHeight = element.outerHeight();
    var clickX = e.pageX - elementOffset.left;
    var clickY = e.pageY - elementOffset.top;

    // Spinner button area (right side)
    var spinnerRight = Utils.cssToPixels(null, element[0], '--spinner-controls-right', 16);
    var spinnerBtnWidth = 28;
    var spinnerBtnHeight = 18;
    var downBtnBottom = 6;
    var upBtnBottom = 26;

    // Check if click is in spinner button area
    if(clickX >= elementWidth - spinnerRight - spinnerBtnWidth &&
      clickX <= elementWidth - spinnerRight)
    {

      var downBtnTop = elementHeight - downBtnBottom - spinnerBtnHeight;
      var downBtnBottomPos = elementHeight - downBtnBottom;
      var upBtnTop = elementHeight - upBtnBottom - spinnerBtnHeight;
      var upBtnBottomPos = elementHeight - upBtnBottom;

      // Check if click is in down button area (::after - 6px from bottom)
      if(clickY >= downBtnTop && clickY <= downBtnBottomPos && e.type === 'mouseup')
      {
        // Down button clicked (decrement)
        var currentVal = parseFloat(input.val()) || 0;
        var step = parseFloat(input.attr('step')) || 1;
        var min = input.attr('min') ? parseFloat(input.attr('min')) : null;
        var newVal = currentVal - step;
        if(min === null || newVal >= min)
        {
          Utils.setValueIfDifferent(input, newVal);
        }
        input.focus();
      }
      // Check if click is in up button area (::before - 26px from bottom)
      else if(clickY >= upBtnTop && clickY <= upBtnBottomPos && e.type === 'mouseup')
      {
        // Up button clicked (increment)
        var currentVal = parseFloat(input.val()) || 0;
        var step = parseFloat(input.attr('step')) || 1;
        var max = input.attr('max') ? parseFloat(input.attr('max')) : null;
        var newVal = currentVal + step;
        if(max === null || newVal <= max)
        {
          Utils.setValueIfDifferent(input, newVal);
        }
        input.focus();
      }
    }

    element.removeClass('pressing-up pressing-down');
  });

  /* ==========================================================================
      SEARCHABLE INPUT API (Internal)
      ========================================================================== */

  var SearchableAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      if(element.data('searchable-api'))
      {
        var instance = element.data('searchable-api');
        if(Utils.isObject(options))
          SearchableAPI._init(instance, options);
        return instance;
      }

      // Validate: element must be .input.searchable or .ui.input.searchable and a div
      Utils.requireType(element, 'div', 'Searchable');
      Utils.requireClasses(element, ['ui', 'input', 'searchable'], 'Searchable');

      // Find or create input
      var inputEl = Utils.findOrCreate(element, 'input[type="text"]', function()
      {
        return $('<input>',
        {
          type: 'text'
        });
      });

      // Create menu if it doesn't exist (inside .input.searchable)
      var menuEl = Utils.findOrCreate(element, '.menu', function()
      {
        return $('<div>',
        {
          class: 'menu'
        });
      });

      // Create content div for showing tags
      var contentEl = Utils.findOrCreate(element, '.content', function()
      {
        return $('<div>',
        {
          class: 'content'
        });
      }, 'prepend');

      // Create instance object
      var instance = {
        _settings:
        {},
        _data:
        {
          input: inputEl,
          menu: menuEl,
          content: contentEl,
          searchInput: null,
          emptyMessage: null,
          loadingMessage: null,
          lastLoadQuery: null,
          highlightedIndex: -1,
          isPressingActionButton: false
        },
        _events:
        {},
        _element: element,
        _init: SearchableAPI._init,
        elm: function()
        {
          return instance._element[0];
        },
        val: function(value)
        {
          if(arguments.length === 0)
          {
            // Getter
            var values = SearchableAPI._getValues(instance);
            var isMultiple = instance._settings.multiple;
            return isMultiple ? values : (values[0] || null);
          }
          else
          {
            // Setter
            return SearchableAPI.set(instance, value);
          }
        },
        get: function()
        {
          var items = SearchableAPI._getItemsFromValues(instance);
          var isMultiple = instance._settings.multiple;
          return isMultiple ? items : (items[0] || null);
        },
        set: function(value)
        {
          return SearchableAPI.set(instance, value);
        },
        select: function(value)
        {
          return SearchableAPI.add(instance, value);
        },
        deselect: function(value)
        {
          return SearchableAPI.remove(instance, value);
        },
        clear: function()
        {
          return SearchableAPI.clear(instance);
        },
        open: function()
        {
          return SearchableAPI.openSearchable(instance);
        },
        close: function()
        {
          return SearchableAPI.closeMenu(instance);
        },
        isOpen: function()
        {
          return instance._element.hasClass('active');
        },
        getItems: function()
        {
          return SearchableAPI.getItems(instance);
        },
        setItems: function(newItems)
        {
          return SearchableAPI.setItems(instance, newItems);
        },
        addItem: function(item)
        {
          return SearchableAPI.addItem(instance, item);
        },
        removeItem: function(value)
        {
          return SearchableAPI.removeItem(instance, value);
        },
        clearItems: function()
        {
          return SearchableAPI.clearItems(instance);
        },
        destroy: function()
        {
          return SearchableAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          SearchableAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));

          // Update display
          SearchableAPI._updateDisplay(instance);
          SearchableAPI._updateActionButton(instance);

          // Update menu if open
          if(instance._element.hasClass('active'))
          {
            var searchInput = instance._data.searchInput;
            var currentQuery = searchInput ? (searchInput.val() || '') : '';
            if(instance._settings.loadItems && currentQuery.length >= instance._settings.minQueryLength)
            {
              SearchableAPI._loadItemsIfNeeded(instance, currentQuery);
            }
            else
            {
              SearchableAPI._filterItems(instance, currentQuery);
            }
          }

          return instance;
        }
      };

      element.data('searchable-api', instance);
      SearchableAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options ||
      {};

      // Merge options
      instance._settings = {
        items: options.items !== undefined ? options.items : (instance._settings.items !== undefined ? instance._settings.items : defaults.searchable.items),
        loadItems: options.loadItems !== undefined ? options.loadItems : (instance._settings.loadItems !== undefined ? instance._settings.loadItems : defaults.searchable.loadItems),
        createItem: options.createItem !== undefined ? options.createItem : (instance._settings.createItem !== undefined ? instance._settings.createItem : defaults.searchable.createItem),
        renderContent: options.renderContent !== undefined ? options.renderContent : (instance._settings.renderContent !== undefined ? instance._settings.renderContent : defaults.searchable.renderContent),
        onSelect: options.onSelect !== undefined ? options.onSelect : instance._settings.onSelect,
        onChange: options.onChange !== undefined ? options.onChange : instance._settings.onChange,
        onDeselect: options.onDeselect !== undefined ? options.onDeselect : instance._settings.onDeselect,
        onOpen: options.onOpen !== undefined ? options.onOpen : instance._settings.onOpen,
        onClose: options.onClose !== undefined ? options.onClose : instance._settings.onClose,
        minQueryLength: options.minQueryLength !== undefined ? options.minQueryLength : (instance._settings.minQueryLength !== undefined ? instance._settings.minQueryLength : defaults.searchable.minQueryLength),
        multiple: options.multiple !== undefined ? options.multiple : (instance._settings.multiple !== undefined ? instance._settings.multiple : instance._element.hasClass('multiple')),
        clearable: options.clearable !== undefined ? options.clearable : (instance._settings.clearable !== undefined ? instance._settings.clearable : defaults.searchable.clearable || instance._element.hasClass('clearable')),
        placeholder: options.placeholder !== undefined ? options.placeholder : (instance._settings.placeholder !== undefined ? instance._settings.placeholder : defaults.searchable.placeholder),
        separator: options.separator !== undefined ? options.separator : (instance._settings.separator !== undefined ? instance._settings.separator : defaults.searchable.separator)
      };

      // Hide the original input
      instance._data.input.css('position', 'absolute').css('opacity', '0').css('pointer-events', 'none').css('width', '1px').css('height', '1px');

      // Check if multiple mode
      if(instance._settings.multiple)
      {
        instance._element.addClass('multiple');
      }
      else
      {
        instance._element.removeClass('multiple');
      }

      // Create search input
      var searchInput = Utils.findOrCreate(instance._data.content, '.search-input', function()
      {
        return $('<input>',
        {
          type: 'text',
          class: 'search-input',
          placeholder: instance._settings.placeholder || instance._data.input.attr('placeholder')
        });
      });
      if(!searchInput.attr('placeholder'))
      {
        searchInput.attr('placeholder', instance._settings.placeholder || instance._data.input.attr('placeholder'));
      }
      instance._data.searchInput = searchInput;

      // Initialize items first (needed to find items by value)
      if(instance._settings.items && Array.isArray(instance._settings.items))
      {
        instance._settings.items.forEach(function(item)
        {
          var itemEl = SearchableAPI._createItem(instance, item);
          if(itemEl)
          {
            instance._data.menu.append(itemEl);
          }
        });
      }

      // Setup event handlers
      SearchableAPI._setupEventHandlers(instance);

      // Initialize display
      SearchableAPI._updateDisplay(instance);
      SearchableAPI._updateActionButton(instance);
    },

    _setupEventHandlers: function(instance)
    {
      var element = instance._element;
      var menu = instance._data.menu;
      var content = instance._data.content;
      var searchInput = instance._data.searchInput;
      var isMultiple = instance._settings.multiple;

      // Remove old handlers
      searchInput.off('input.searchable keydown.searchable focus.searchable');
      element.off('mousedown.searchable mouseup.searchable mouseleave.searchable');
      content.off('click.searchable');

      // Search input events
      searchInput.on('input.searchable', function()
      {
        var value = $(this).val() || '';
        /*
        if(!isMultiple && SearchableAPI._getValues(instance).length === 0)
        {
          SearchableAPI._updateHiddenInput(instance);
        }
          */

        SearchableAPI._updateActionButton(instance);

        if(element.hasClass('active'))
        {
          if(value.length >= instance._settings.minQueryLength)
          {
            menu.addClass('active');
            if(instance._settings.loadItems)
            {
              SearchableAPI._loadItemsIfNeeded(instance, value);
            }
            else
            {
              SearchableAPI._filterItems(instance, value);
            }
          }
          else
          {
            menu.removeClass('active');
          }
        }
        else
        {
          menu.removeClass('active');
        }
      });

      element.on('mousedown.searchable', function(e)
      {
        if($(e.target).closest('.content .tag').length)
        {
          e.preventDefault();
          return;
        }
        if(Utils.isActionButtonClick(element, e) && element.hasClass('clear'))
        {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if(!element.hasClass('active'))
        {
          SearchableAPI.openSearchable(instance);
        }
      });

      searchInput.on('focus.searchable', function()
      {
        SearchableAPI.openSearchable(instance);
        SearchableAPI._updateActionButton(instance);
        SearchableAPI._openMenu(instance);
      });

      searchInput.on('keydown.searchable', function(e)
      {
        var visibleItems = menu.find('.item:not(.filtered):not(.empty-message):not(.loading-message)');
        var inputValue = searchInput.val() || '';

        if(e.keyCode === 38)
        {
          if(!element.hasClass('active'))
          {
            SearchableAPI.openSearchable(instance);
            return;
          }
          e.preventDefault();
          instance._data.highlightedIndex = Math.max(-1, instance._data.highlightedIndex - 1);
          visibleItems.removeClass('highlighted');
          if(instance._data.highlightedIndex >= 0)
          {
            visibleItems.eq(instance._data.highlightedIndex).addClass('highlighted');
          }
        }
        else if(e.keyCode === 40)
        {
          if(!element.hasClass('active'))
          {
            SearchableAPI.openSearchable(instance);
            return;
          }
          e.preventDefault();
          instance._data.highlightedIndex = Math.min(visibleItems.length - 1, instance._data.highlightedIndex + 1);
          visibleItems.removeClass('highlighted');
          if(instance._data.highlightedIndex >= 0)
          {
            visibleItems.eq(instance._data.highlightedIndex).addClass('highlighted');
          }
        }
        else if(e.keyCode === 13)
        {
          e.preventDefault();
          if(element.hasClass('active'))
          {
            if(instance._data.highlightedIndex >= 0 && visibleItems.length > 0)
            {
              visibleItems.eq(instance._data.highlightedIndex).click();
            }
            else if(inputValue.trim())
            {
              if(isMultiple)
              {
                var newValue = inputValue.trim();
                SearchableAPI._addSelection(instance, newValue, newValue);
                searchInput.val('');
                searchInput.focus();
                SearchableAPI._updateActionButton(instance);
              }
              else
              {
                var newValue = inputValue.trim();
                SearchableAPI._addSelection(instance, newValue, newValue);
                searchInput.val('');
                SearchableAPI._updateActionButton(instance);
                SearchableAPI.closeMenu(instance);
              }
            }
          }
          else
          {
            SearchableAPI.openSearchable(instance);
            SearchableAPI._openMenu(instance);
          }
        }
        else if(e.keyCode === 187 && e.shiftKey)
        {
          if(isMultiple && inputValue.trim())
          {
            e.preventDefault();
            var newValue = inputValue.trim();
            SearchableAPI._addSelection(instance, newValue, newValue);
            searchInput.val('');
            searchInput.focus();
            SearchableAPI._updateActionButton(instance);
          }
        }
        else if(e.keyCode === 27)
        {
          e.preventDefault();
          SearchableAPI.closeMenu(instance);
        }
      });

      // Content click handler
      content.on('click.searchable', function(e)
      {
        if($(e.target).is('.tag, .tag *'))
        {
          return;
        }
        if(!element.hasClass('active'))
        {
          e.preventDefault();
          SearchableAPI.openSearchable(instance);
          SearchableAPI._openMenu(instance);
        }
      });

      // Action button handlers
      element.on('mousedown.searchable', function(e)
      {
        if(Utils.isActionButtonClick(element, e))
        {
          e.preventDefault();
          e.stopPropagation();
          element.addClass('pressing');
          instance._data.isPressingActionButton = true;
        }
      });

      element.on('mouseup.searchable', function(e)
      {
        if(instance._data.isPressingActionButton)
        {
          e.preventDefault();
          e.stopPropagation();
          element.removeClass('pressing');
          instance._data.isPressingActionButton = false;

          if(element.hasClass('add'))
          {
            var inputValue = searchInput.val() || '';
            if(inputValue.trim())
            {
              var newValue = inputValue.trim();
              SearchableAPI._addSelection(instance, newValue, newValue);
              searchInput.val('');
              searchInput.focus();
              SearchableAPI._updateActionButton(instance);
            }
          }
          else if(element.hasClass('clear'))
          {
            SearchableAPI._setValues(instance, []);
            searchInput.val('');
            SearchableAPI._updateDisplay(instance);
            SearchableAPI._updateActionButton(instance);

            if(element.hasClass('active'))
            {
              SearchableAPI._filterItems(instance, searchInput.val() || '');
            }
          }
        }
      });

      element.on('mouseleave.searchable', function(e)
      {
        if(instance._data.isPressingActionButton)
        {
          element.removeClass('pressing');
          instance._data.isPressingActionButton = false;
        }
      });

      // Item handlers
      SearchableAPI._bindItemHandlers(instance);
    },

    _getValues: function(instance)
    {
      var inputValue = instance._data.input.val() || '';
      var isMultiple = instance._settings.multiple;
      
      if(!inputValue)
      {
        return [];
      }
      
      if(isMultiple)
      {
        var separator = instance._settings.separator || ',';
        var escapeSeparator = Array.from(separator, ch => `&#${ch.codePointAt(0)};`).join('');
        return inputValue.split(separator).map(function(v)
        {
          return decodeURIComponent(v.trim()).replace(new RegExp(escapeSeparator, 'g'), separator);
        }).filter(function(v)
        {
          return v;
        });
      }
      else
      {
        return [inputValue.trim()].filter(function(v)
        {
          return v;
        });
      }
    },

    _setValues: function(instance, values)
    {
      var isMultiple = instance._settings.multiple;
 
      if(!values || values.length === 0)
      {
        if(Utils.setValueIfDifferent(instance._data.input, ''))
        {
          Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
        }
        return;
      }

      var str = values[0] || '';
      if(isMultiple)
      {
        var separator = instance._settings.separator || ',';
        var escapeSeparator = Array.from(separator, ch => `&#${ch.codePointAt(0)};`).join('');
        str = values.map(value => encodeURIComponent(value.trim().replace(separator, escapeSeparator))).join(separator);
      }
        
      if(Utils.setValueIfDifferent(instance._data.input, str))
      {
        Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
      }
    },

    _getItemsFromValues: function(instance)
    {
      var values = SearchableAPI._getValues(instance);
      var items = [];
      
      for(var i = 0; i < values.length; i++)
      {
        var value = values[i];
        var foundItem = SearchableAPI._findItemByValue(instance, value);
        if(foundItem)
        {
          items.push(foundItem);
        }
        else
        {
          items.push(
          {
            value: value,
            text: value
          });
        }
      }
      
      return items;
    },

    _findItemByValue: function(instance, value)
    {
      var normalizedValue = (value || '').toString().trim();
      if(!normalizedValue)
      {
        return null;
      }

      // Search in DOM items
      var items = instance._data.menu.find('.item:not(.empty-message):not(.loading-message)');
      var foundItemEl = null;

      items.each(function()
      {
        var itemEl = $(this);
        var itemValue = itemEl.attr('data-value') || '';
        if(itemValue.toString().trim() === normalizedValue)
        {
          foundItemEl = itemEl;
          return false; // Break loop
        }
      });

      if(foundItemEl)
      {
        return {
          value: foundItemEl.attr('data-value') || foundItemEl.text(),
          text: foundItemEl.text()
        };
      }

      return null;
    },

    _createItem: function(instance, item)
    {
      var createItemFn = instance._settings.createItem || function(item)
      {
        var itemEl;
        if(typeof item === 'string')
        {
          itemEl = $('<div>',
          {
            class: 'item',
            'data-value': item,
            text: item
          });
        }
        else if(typeof item === 'object' && item !== null)
        {
          if(item instanceof jQuery || item.nodeType)
          {
            itemEl = $(item);
            if(!itemEl.hasClass('item'))
            {
              itemEl.addClass('item');
            }
            if(!itemEl.attr('data-value') && item.value)
            {
              itemEl.attr('data-value', item.value);
            }
          }
          else
          {
            itemEl = $('<div>',
            {
              class: 'item',
              'data-value': item.value || item.text || '',
              text: item.text || item.value || ''
            });
          }
        }
        return itemEl;
      };
      return createItemFn(item);
    },

    _bindItemHandlers: function(instance)
    {
      var items = instance._data.menu.find('.item:not(.empty-message):not(.loading-message)');
      items.off('click.searchable-item');
      items.on('click.searchable-item', function(e)
      {
        e.preventDefault();
        e.stopPropagation();

        var itemEl = $(this);
        var value = itemEl.attr('data-value');
        var text = itemEl.text();

        instance._data.searchInput.val('');
        SearchableAPI._addSelection(instance, value, text);

        if(instance._settings.multiple)
        {
          if(instance._element.hasClass('active'))
          {
            instance._data.searchInput.focus();
          }
        }
        else
        {
          SearchableAPI.closeMenu(instance);
        }
      });
    },

    _updateActionButton: function(instance)
    {
      var values = SearchableAPI._getValues(instance);
      var inputValue = instance._data.searchInput.val() || '';
      var hasText = inputValue.trim().length > 0;
      var hasValue = values.length > 0 || hasText;

      instance._element.removeClass('clear add action-button');

      if((instance._settings.multiple) && instance._element.hasClass('active') && hasText)
      {
        instance._element.addClass('action-button add');
      }
      else if(hasValue && instance._element.hasClass('clearable'))
      {
        instance._element.addClass('action-button clear');
      }
    },

    _showLoadingMessage: function(instance)
    {
      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
      if(instance._data.emptyMessage)
      {
        instance._data.emptyMessage.remove();
        instance._data.emptyMessage = null;
      }

      instance._data.loadingMessage = $('<div>',
      {
        class: 'item loading-message',
        text: labels.searchable.loading
      });
      instance._data.menu.append(instance._data.loadingMessage);
    },

    _hideLoadingMessage: function(instance)
    {
      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
    },

    _updateEmptyMessage: function(instance)
    {
      var visibleItems = instance._data.menu.find('.item:not(.filtered):not(.empty-message):not(.loading-message)');

      if(visibleItems.length === 0)
      {
        if(instance._data.loadingMessage)
        {
          if(instance._data.emptyMessage)
          {
            instance._data.emptyMessage.remove();
            instance._data.emptyMessage = null;
          }
          return;
        }

        if(!instance._data.emptyMessage)
        {
          instance._data.emptyMessage = $('<div>',
          {
            class: 'item empty-message',
            text: labels.searchable.noOptions
          });
          instance._data.menu.append(instance._data.emptyMessage);
        }
      }
      else
      {
        if(instance._data.emptyMessage)
        {
          instance._data.emptyMessage.remove();
          instance._data.emptyMessage = null;
        }
      }
    },

    _loadItemsIfNeeded: function(instance, query)
    {
      if(!instance._settings.loadItems || typeof instance._settings.loadItems !== 'function')
      {
        return;
      }

      query = query || '';

      if(query.length < instance._settings.minQueryLength)
      {
        return;
      }

      if(instance._data.lastLoadQuery === query)
      {
        return;
      }

      instance._data.lastLoadQuery = query;

      instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').remove();
      SearchableAPI._showLoadingMessage(instance);

      instance._settings.loadItems.call(instance._data.input[0], query, function(newItems)
      {
        SearchableAPI._hideLoadingMessage(instance);

        if(Array.isArray(newItems))
        {
          instance._data.menu.empty();

          newItems.forEach(function(item)
          {
            item = SearchableAPI._createItem(instance, item);
            if(item)
            {
              instance._data.menu.append(item);
            }
          });

          SearchableAPI._bindItemHandlers(instance);
          SearchableAPI._filterItems(instance, query);
        }
        else
        {
          SearchableAPI._updateEmptyMessage(instance);
        }
      });
    },

    _isItemSelected: function(instance, itemValue)
    {
      var isMultiple = instance._settings.multiple;
      var values = SearchableAPI._getValues(instance);

      if(!isMultiple)
      {
        return false;
      }

      var normalizedValue = (itemValue || '').toString().trim().toLowerCase();

      for(var i = 0; i < values.length; i++)
      {
        var existingNormalizedValue = (values[i] || '').toString().trim().toLowerCase();
        if(existingNormalizedValue === normalizedValue)
        {
          return true;
        }
      }
      return false;
    },

    _filterItems: function(instance, query)
    {
      var items = instance._data.menu.find('.item:not(.empty-message):not(.loading-message)');
      var searchQuery = (query || '').toLowerCase().trim();

      items.each(function()
      {
        var itemEl = $(this);
        var itemValue = itemEl.attr('data-value');
        var itemText = itemEl.text() || '';
        var text = itemText.toLowerCase();

        var matchesQuery = searchQuery === '' || text.indexOf(searchQuery) > -1;
        var isSelected = SearchableAPI._isItemSelected(instance, itemValue);

        if(!matchesQuery || isSelected)
        {
          itemEl.addClass('filtered');
          itemEl.removeClass('highlighted');
        }
        else
        {
          itemEl.removeClass('filtered');
        }
      });

      SearchableAPI._updateEmptyMessage(instance);
    },

    _addSelection: function(instance, value, text)
    {
      var isMultiple = instance._settings.multiple;
      var values = SearchableAPI._getValues(instance);

      if(isMultiple)
      {
        var normalizedValue = (value || '').toString().trim().toLowerCase();

        var alreadyExists = false;
        for(var i = 0; i < values.length; i++)
        {
          var existingNormalizedValue = (values[i] || '').toString().trim().toLowerCase();
          if(existingNormalizedValue === normalizedValue)
          {
            alreadyExists = true;
            break;
          }
        }
        
        if(alreadyExists)
          return;
        
        values.push(value);
        SearchableAPI._setValues(instance, values);

        if(instance._element.hasClass('active'))
        {
          SearchableAPI._filterItems(instance, instance._data.searchInput.val() || '');
        }
      }
      else
      {
        SearchableAPI._setValues(instance, [value]);
      }

      Utils.callEvent(instance._element, 'select', instance._settings.onSelect, instance, value);
      SearchableAPI._updateDisplay(instance);
      SearchableAPI._updateActionButton(instance);
    },

    _removeSelection: function(instance, value)
    {
      var values = SearchableAPI._getValues(instance);
      var selectedItems = SearchableAPI._getItemsFromValues(instance);

      var normalizedValue = (value || '').toString().trim().toLowerCase();

      var tag = instance._data.content.find('.tag').filter(function()
      {
        var tagValue = $(this).attr('data-value');
        var tagNormalizedValue = (tagValue || '').toString().trim().toLowerCase();
        return tagNormalizedValue === normalizedValue;
      });

      var index = -1;
      for(var i = 0; i < values.length; i++)
      {
        var existingValue = (values[i] || '').toString().trim().toLowerCase();
        var existingText = (selectedItems[i] ? (selectedItems[i].text || values[i] || '') : '').toString().trim().toLowerCase();

        if(existingValue === normalizedValue || existingText === normalizedValue)
        {
          index = i;
          break;
        }
      }

      if(index > -1)
      {    
        if(tag.length > 0)
        {
          tag.addClass('tag-exit');

          values.splice(index, 1);
          SearchableAPI._setValues(instance, values);
          Utils.callEvent(instance._element, 'deselect', instance._settings.onDeselect, instance, value);

          setTimeout(function()
          {
            tag.remove();
            SearchableAPI._updateDisplay(instance);
            SearchableAPI._updateActionButton(instance);

            if(instance._element.hasClass('active'))
            {
              SearchableAPI._filterItems(instance, instance._data.searchInput.val() || '');
            }
          }, 200);
        }
        else
        {
          values.splice(index, 1);
          SearchableAPI._setValues(instance, values);

          Utils.callEvent(instance._element, 'deselect', instance._settings.onDeselect, instance, value);

          SearchableAPI._updateDisplay(instance);
          SearchableAPI._updateActionButton(instance);

          if(instance._element.hasClass('active'))
          {
            SearchableAPI._filterItems(instance, instance._data.searchInput.val() || '');
          }
        }
      }

      return instance;
    },

    _updateDisplay: function(instance)
    {
      var element = instance._element;
      var input = instance._data.input;
      var content = instance._data.content;
      var searchInput = instance._data.searchInput;
      var isMultiple = instance._settings.multiple;
      var selectedItems = SearchableAPI._getItemsFromValues(instance);

      searchInput.detach();

      var existingValues = [];
      var tagsToKeep = $();
      content.find('.tag').each(function()
      {
        var tag = $(this);
        if(tag.hasClass('tag-exit'))
        {
          tagsToKeep = tagsToKeep.add(tag);
        }
        else
        {
          existingValues.push(tag.attr('data-value'));
        }
      });

      content.empty();
      content.append(tagsToKeep);

      var placeholder = instance._settings.placeholder || input.attr('placeholder');

      if(isMultiple)
      {
        selectedItems.forEach(function(item)
        {
          var isNew = existingValues.indexOf(item.value) === -1;
          var tag = $('<span>',
          {
            class: isNew ? 'tag tag-enter' : 'tag',
            html: '<span>' + item.text + '</span><span class="remove"><i class="fas fa-times"></i></span>'
          });
          tag.attr('data-value', item.value);
          content.append(tag);

          if(isNew)
          {
            setTimeout(function()
            {
              tag.removeClass('tag-enter');
            }, 200);
          }
        });

        var isOpen = element.hasClass('active');
        var searchInputValue = searchInput.val() || '';

        if(isOpen)
        {
          if(!searchInput.parent().is(content))
          {
            content.append(searchInput);
          }
          searchInput.show();
        }
        else
        {
          searchInput.hide();
          if(searchInput.parent().is(content))
          {
            searchInput.detach();
          }
          if(selectedItems.length === 0 && !searchInputValue.trim())
          {
            if(instance._settings.renderContent)
            {
              var rendered = instance._settings.renderContent.call(input[0], null, placeholder);
              var renderedEl = Utils.toElement(rendered);
              if(renderedEl)
              {
                content.empty().append(renderedEl);
              }
              else
              {
                content.text(placeholder);
              }
            }
            else
            {
              content.text(placeholder);
            }
            content.removeClass('has-selection');
          }
          else
          {
            if(selectedItems.length > 0)
            {
              if(instance._settings.renderContent && !isOpen)
              {
                var rendered = instance._settings.renderContent.call(input[0], selectedItems, placeholder);
                var renderedEl = Utils.toElement(rendered);
                if(renderedEl)
                {
                  content.empty().append(renderedEl);
                }
              }
              content.addClass('has-selection');
            }
            else if(searchInputValue.trim())
            {
              if(instance._settings.renderContent)
              {
                var rendered = instance._settings.renderContent.call(input[0], null, searchInputValue);
                var renderedEl = Utils.normalizeRendered(rendered);
                if(renderedEl)
                {
                  content.empty().append(renderedEl);
                }
                else
                {
                  content.text(searchInputValue);
                }
              }
              else
              {
                content.text(searchInputValue);
              }
              content.addClass('has-selection');
            }
          }
        }

        content.off('click', '.tag');
        content.on('click', '.tag', function(e)
        {
          e.stopPropagation();
          var tag = $(this).closest('.tag');
          var value = tag.attr('data-value');
          SearchableAPI._removeSelection(instance, value);
          if(element.hasClass('active'))
          {
            searchInput.focus();
          }
        });

        if(selectedItems.length > 0)
        {
          content.addClass('has-selection');
        }
        else if(!isOpen)
        {
          content.removeClass('has-selection');
        }
      }
      else
      {
        var isOpen = element.hasClass('active');
        var searchInputValue = searchInput.val() || '';

        if(selectedItems.length > 0)
        {
          var selectedItem = selectedItems[0];
          if(!isOpen)
          {
            if(instance._settings.renderContent)
            {
              var rendered = instance._settings.renderContent.call(input[0], selectedItem, placeholder);
              if(rendered !== undefined && rendered !== null)
              {
                if(typeof rendered === 'string')
                {
                  content.html(rendered);
                }
                else if(rendered instanceof jQuery)
                {
                  content.empty().append(rendered);
                }
                else
                {
                  content.text(selectedItem.text);
                }
              }
              else
              {
                content.text(selectedItem.text);
              }
            }
            else
            {
              content.text(selectedItem.text);
            }
            content.addClass('has-selection');
            searchInput.hide();
            if(searchInput.parent().is(content))
            {
              searchInput.detach();
            }
          }
          else
          {
            if(!searchInput.parent().is(content))
            {
              content.append(searchInput);
            }
            searchInput.show();
          }
        }
        else
        {
          if(!isOpen)
          {
            if(searchInputValue.trim())
            {
              if(instance._settings.renderContent)
              {
                var rendered = instance._settings.renderContent.call(input[0], null, searchInputValue);
                if(rendered !== undefined && rendered !== null)
                {
                  if(typeof rendered === 'string')
                  {
                    content.html(rendered);
                  }
                  else if(rendered instanceof jQuery)
                  {
                    content.empty().append(rendered);
                  }
                  else
                  {
                    content.text(searchInputValue);
                  }
                }
                else
                {
                  content.text(searchInputValue);
                }
              }
              else
              {
                content.text(searchInputValue);
              }
              content.addClass('has-selection');
            }
            else
            {
              if(instance._settings.renderContent)
              {
                var rendered = instance._settings.renderContent.call(input[0], null, placeholder);
                if(rendered !== undefined && rendered !== null)
                {
                  if(typeof rendered === 'string')
                  {
                    content.html(rendered);
                  }
                  else if(rendered instanceof jQuery)
                  {
                    content.empty().append(rendered);
                  }
                  else
                  {
                    content.text(placeholder);
                  }
                }
                else
                {
                  content.text(placeholder);
                }
              }
              else
              {
                content.text(placeholder);
              }
              content.removeClass('has-selection');
            }
            searchInput.hide();
            if(searchInput.parent().is(content))
            {
              searchInput.detach();
            }
          }
          else
          {
            if(!searchInput.parent().is(content))
            {
              content.append(searchInput);
            }
            searchInput.show();
          }
        }
      }

      if(!searchInput.parent().length)
      {
        element.append(searchInput);
        searchInput.hide();
      }
    },

    _openMenu: function(instance)
    {
      if(!instance._element.hasClass('active'))
      {
        instance._data.menu.removeClass('active');
        return;
      }

      var currentValue = instance._data.searchInput.val() || '';
      if(currentValue.length < instance._settings.minQueryLength)
      {
        instance._data.menu.removeClass('active');
        return;
      }

      instance._data.menu.addClass('active');

      if(instance._settings.loadItems)
      {
        SearchableAPI._loadItemsIfNeeded(instance, currentValue);
      }
      else
      {
        SearchableAPI._filterItems(instance, currentValue);
      }
    },

    openSearchable: function(instance)
    {
      if(instance._element.hasClass('active'))
      {
        return instance;
      }

      instance._element.addClass('active');
      SearchableAPI._updateDisplay(instance);
      SearchableAPI._updateActionButton(instance);
      SearchableAPI._openMenu(instance);

      setTimeout(function()
      {
        instance._data.searchInput.focus();
      }, 0);

      // Trigger onOpen callback
      Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
      return instance;
    },

    closeMenu: function(instance)
    {
      if(!instance._element.hasClass('active'))
      {
        return instance;
      }

      var searchQuery = instance._data.searchInput.val().trim();
      var isMultiple = instance._settings.multiple;
      if(searchQuery && !isMultiple)
      {
         SearchableAPI._addSelection(instance, searchQuery, searchQuery);
      }

      instance._element.removeClass('active');
      instance._data.menu.removeClass('active');
      instance._data.highlightedIndex = -1;
      SearchableAPI._updateDisplay(instance);
      SearchableAPI._updateActionButton(instance);

      // Trigger onClose callback
      Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);

      return instance;
    },

    set: function(instance, value)
    {
      var isMultiple = instance._settings.multiple;

      if(value === null || value === undefined || value === '' ||
        (Array.isArray(value) && value.length === 0))
      {
        instance._data.searchInput.val('');
        SearchableAPI._setValues(instance, []);
        SearchableAPI._updateDisplay(instance);
        SearchableAPI._updateActionButton(instance);
        return instance;
      }

      var valuesToSet = [];

      if(isMultiple)
      {
        var valuesArray = Array.isArray(value) ? value : [value];

        for(var i = 0; i < valuesArray.length; i++)
        {
          var v = valuesArray[i];
          if(v === null || v === undefined || v === '')
          {
            continue;
          }
          
          valuesToSet.push(v);
        }
      }
      else
      {
        valuesToSet = [value];
      }

      SearchableAPI._setValues(instance, valuesToSet);
      SearchableAPI._updateDisplay(instance);
      SearchableAPI._updateActionButton(instance);
      return instance;
    },

    add: function(instance, value)
    {
      if(value === null || value === undefined || value === '')
      {
        return instance;
      }

      if(instance._settings.multiple)
      {
        var valuesToAdd = Array.isArray(value) ? value : [value];

        valuesToAdd.forEach(function(v)
        {
          if(v === null || v === undefined || v === '')
          {
            return;
          }

          var found = false;
          instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
          {
            var itemEl = $(this);
            if(itemEl.attr('data-value') === v)
            {
              var text = itemEl.text();
              SearchableAPI._addSelection(instance, v, text);
              found = true;
              return false;
            }
          });
          if(!found)
          {
            SearchableAPI._addSelection(instance, v, v);
          }
        });
      }
      else
      {
        var found = false;
        instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
        {
          var itemEl = $(this);
          if(itemEl.attr('data-value') === value)
          {
            var text = itemEl.text();
            SearchableAPI._addSelection(instance, value, text);
            found = true;
            return false;
          }
        });
        if(!found)
        {
          SearchableAPI._addSelection(instance, value, value);
        }
      }

      return instance;
    },

    remove: function(instance, value)
    {
      if(value === null || value === undefined || value === '')
      {
        return instance;
      }

      if(instance._settings.multiple)
      {
        var valuesToRemove = Array.isArray(value) ? value : [value];

        valuesToRemove.forEach(function(v)
        {
          if(v === null || v === undefined || v === '')
          {
            return;
          }
          SearchableAPI._removeSelection(instance, v);
        });
      }
      else
      {
        var normalizedValue = (value || '').toString().trim().toLowerCase();

        var values = SearchableAPI._getValues(instance);
        if(values.length > 0 && normalizedValue === (values[0] || '').toString().trim().toLowerCase())
        {
          SearchableAPI._removeSelection(instance, value);
        }
      }

      return instance;
    },

    clear: function(instance)
    {
      SearchableAPI._setValues(instance, []);
      instance._data.searchInput.val('');
      SearchableAPI._updateDisplay(instance);
      SearchableAPI.closeMenu(instance);
      return instance;
    },

    getItems: function(instance)
    {
      var items = [];
      instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
      {
        var itemEl = $(this);
        items.push(
        {
          value: itemEl.attr('data-value'),
          text: itemEl.text() || itemEl.attr('data-value') || ''
        });
      });
      return items;
    },

    setItems: function(instance, newItems)
    {
      if(!Array.isArray(newItems))
      {
        return instance;
      }

      instance._settings.items = newItems;

      instance._data.menu.empty();

      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
      if(instance._data.emptyMessage)
      {
        instance._data.emptyMessage.remove();
        instance._data.emptyMessage = null;
      }

      newItems.forEach(function(item)
      {
        var itemEl = SearchableAPI._createItem(instance, item);
        if(itemEl)
        {
          instance._data.menu.append(itemEl);
        }
      });

      SearchableAPI._bindItemHandlers(instance);

      if(instance._element.hasClass('active'))
      {
        SearchableAPI._filterItems(instance, instance._data.searchInput.val() || '');
      }

      return instance;
    },

    addItem: function(instance, item)
    {
      if(!instance._settings.items)
      {
        instance._settings.items = [];
      }

      instance._settings.items.push(item);

      var itemEl = SearchableAPI._createItem(instance, item);
      if(itemEl)
      {
        instance._data.menu.append(itemEl);
        SearchableAPI._bindItemHandlers(instance);

        if(instance._element.hasClass('active'))
        {
          SearchableAPI._filterItems(instance, instance._data.searchInput ? (instance._data.searchInput.val() || '') : '');
        }
      }

      return instance;
    },

    removeItem: function(instance, value)
    {
      if(!instance._settings.items)
      {
        return instance;
      }

      // Remove from settings
      instance._settings.items = instance._settings.items.filter(function(item)
      {
        var itemValue = (typeof item === 'object' && item.value !== undefined) ? item.value : item;
        return itemValue !== value;
      });

      // Remove from DOM
      var itemEl = instance._data.menu.find('.item').filter(function()
      {
        return $(this).attr('data-value') === value;
      });

      if(itemEl.length > 0)
      {
        itemEl.remove();

        if(instance._element.hasClass('active'))
        {
          SearchableAPI._filterItems(instance, instance._data.searchInput ? (instance._data.searchInput.val() || '') : '');
        }
      }

      return instance;
    },

    clearItems: function(instance)
    {
      instance._settings.items = [];

      instance._data.menu.empty();

      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
      if(instance._data.emptyMessage)
      {
        instance._data.emptyMessage.remove();
        instance._data.emptyMessage = null;
      }

      if(instance._element.hasClass('active'))
      {
        SearchableAPI._filterItems(instance, instance._data.searchInput ? (instance._data.searchInput.val() || '') : '');
      }

      return instance;
    },

    destroy: function(instance)
    {
      instance._element.off('.searchable');
      instance._element.removeData('searchable-api');
      return instance;
    }
  };

  $(document).on('click.searchable', function(e)
  {
    $('.ui.input.searchable').each(function()
    {
      var element = $(this);
      var instance = element.data('searchable-api');
      if(instance && instance._element.hasClass('active'))
      {
        if(!element.is(e.target) && element.has(e.target).length === 0)
        {
          SearchableAPI.closeMenu(instance);
        }
      }
    });
  });

  $.fn.searchable = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('searchable-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return SearchableAPI.setup(elm, options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      val: function(value)
      {
        if(arguments.length === 0)
        {
          // Getter - return first item's value
          return api[0].val();
        }
        else
        {
          // Setter - set value on all items
          for (var i = 0; i < api.length; i++)
          {
            var item = api[i];
            item.val(value);
          }
          return this;
        }
      },
      get: function()
      {
        return api[0].get();
      },
      set: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.set(value);
        }
        return this;
      },
      select: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.select(value);
        }
        return this;
      },
      deselect: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.deselect(value);
        }
        return this;
      },
      clear: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.clear();
        }
        return this;
      },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      getItems: function()
      {
        return api[0].getItems();
      },
      setItems: function(newItems)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.setItems(newItems);
        }
        return this;
      },
      addItem: function(item)
      {
        for (var i = 0; i < api.length; i++)
        {
          var apiItem = api[i];
          apiItem.addItem(item);
        }
        return this;
      },
      removeItem: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var apiItem = api[i];
          apiItem.removeItem(value);
        }
        return this;
      },
      clearItems: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.clearItems();
        }
        return this;
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  /* ==========================================================================
      DROPDOWN INPUT API (Internal)
      ========================================================================== */

  var DropdownAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      if(element.data('dropdown-api'))
      {
        var instance = element.data('dropdown-api');
        if(Utils.isObject(options))
          DropdownAPI._init(instance, options);
        return instance;
      }

      // Validate: element must be .input.dropdown and a div
      Utils.requireType(element, 'div', 'Dropdown');
      Utils.requireClasses(element, ['ui', 'input', 'dropdown'], 'Dropdown');

      // Find or create input
      var inputEl = Utils.findOrCreate(element, 'input[type="text"]', function()
      {
        return $('<input>',
        {
          type: 'text'
        });
      });

      // Create menu if it doesn't exist (inside .input.dropdown)
      var menuEl = Utils.findOrCreate(element, '.menu', function()
      {
        return $('<div>',
        {
          class: 'menu'
        });
      });

      // Create content div for showing tags
      var contentEl = Utils.findOrCreate(element, '.content', function()
      {
        return $('<div>',
        {
          class: 'content'
        });
      }, 'prepend');

      // Create instance object
      var instance = {
        _settings:
        {},
        _data:
        {
          input: inputEl,
          menu: menuEl,
          content: contentEl,
          searchInput: null,
          emptyMessage: null,
          loadingMessage: null,
          lastLoadQuery: null,
          highlightedIndex: -1,
          isPressingActionButton: false
        },
        _events:
        {},
        _element: element,
        _init: DropdownAPI._init,
        elm: function()
        {
          return instance._element[0];
        },
        val: function(value)
        {
          if(arguments.length === 0)
          {
            // Getter
            var values = DropdownAPI._getValues(instance);
            var isMultiple = instance._settings.multiple;
            return isMultiple ? values : (values[0] || null);
          }
          else
          {
            // Setter
            return DropdownAPI.set(instance, value);
          }
        },
        get: function()
        {
          var items = DropdownAPI._getItemsFromValues(instance);
          var isMultiple = instance._settings.multiple;
          return isMultiple ? items : (items[0] || null);
        },
        set: function(value)
        {
          return DropdownAPI.set(instance, value);
        },
        select: function(value)
        {
          return DropdownAPI.add(instance, value);
        },
        deselect: function(value)
        {
          return DropdownAPI.remove(instance, value);
        },
        clear: function()
        {
          return DropdownAPI.clear(instance);
        },
        open: function()
        {
          return DropdownAPI.openDropdown(instance);
        },
        close: function()
        {
          return DropdownAPI.closeMenu(instance);
        },
        isOpen: function()
        {
          return instance._element.hasClass('active');
        },
        getItems: function()
        {
          return DropdownAPI.getItems(instance);
        },
        setItems: function(newItems)
        {
          return DropdownAPI.setItems(instance, newItems);
        },
        addItem: function(item)
        {
          return DropdownAPI.addItem(instance, item);
        },
        removeItem: function(value)
        {
          return DropdownAPI.removeItem(instance, value);
        },
        clearItems: function()
        {
          return DropdownAPI.clearItems(instance);
        },
        destroy: function()
        {
          return DropdownAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          DropdownAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));

          // Update display
          DropdownAPI._updateDisplay(instance);
          DropdownAPI._updateActionButton(instance);

          // Update menu if open
          if(instance._element.hasClass('active'))
          {
            var currentQuery = instance._settings.searchable === true && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
            if(instance._settings.loadItems && currentQuery.length >= instance._settings.minQueryLength)
            {
              DropdownAPI._loadItemsIfNeeded(instance, currentQuery);
            }
            else
            {
              DropdownAPI._filterItems(instance, currentQuery);
            }
          }

          return instance;
        }
      };

      element.data('dropdown-api', instance);
      DropdownAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options ||
      {};

      // Merge options
      instance._settings = {
        items: options.items !== undefined ? options.items : (instance._settings.items !== undefined ? instance._settings.items : defaults.dropdown.items),
        loadItems: options.loadItems !== undefined ? options.loadItems : (instance._settings.loadItems !== undefined ? instance._settings.loadItems : defaults.dropdown.loadItems),
        createItem: options.createItem !== undefined ? options.createItem : (instance._settings.createItem !== undefined ? instance._settings.createItem : defaults.dropdown.createItem),
        renderContent: options.renderContent !== undefined ? options.renderContent : (instance._settings.renderContent !== undefined ? instance._settings.renderContent : defaults.dropdown.renderContent),
        onSelect: options.onSelect !== undefined ? options.onSelect : instance._settings.onSelect,
        onChange: options.onChange !== undefined ? options.onChange : instance._settings.onChange,
        onDeselect: options.onDeselect !== undefined ? options.onDeselect : instance._settings.onDeselect,
        onOpen: options.onOpen !== undefined ? options.onOpen : instance._settings.onOpen,
        onClose: options.onClose !== undefined ? options.onClose : instance._settings.onClose,
        minQueryLength: options.minQueryLength !== undefined ? options.minQueryLength : (instance._settings.minQueryLength !== undefined ? instance._settings.minQueryLength : defaults.dropdown.minQueryLength),
        searchable: options.searchable !== undefined ? options.searchable : (instance._settings.searchable !== undefined ? instance._settings.searchable : defaults.dropdown.searchable || instance._element.hasClass('searchable')),
        multiple: options.multiple !== undefined ? options.multiple : (instance._settings.multiple !== undefined ? instance._settings.multiple : defaults.dropdown.multiple || instance._element.hasClass('multiple')),
        clearable: options.clearable !== undefined ? options.clearable : (instance._settings.clearable !== undefined ? instance._settings.clearable : defaults.dropdown.clearable || instance._element.hasClass('clearable')),
        placeholder: options.placeholder !== undefined ? options.placeholder : (instance._settings.placeholder !== undefined ? instance._settings.placeholder : defaults.dropdown.placeholder),
        separator: options.separator !== undefined ? options.separator : (instance._settings.separator !== undefined ? instance._settings.separator : defaults.dropdown.separator)
      };

      // Hide the original input
      instance._data.input.css('position', 'absolute').css('opacity', '0').css('pointer-events', 'none').css('width', '1px').css('height', '1px');

      // Check if multiple mode
      if(instance._settings.multiple)
      {
        instance._element.addClass('multiple');
      }
      else
      {
        instance._element.removeClass('multiple');
      }

      // Apply clearable class if option is enabled
      if(instance._settings.clearable)
      {
        instance._element.addClass('clearable');
      }
      else
      {
        instance._element.removeClass('clearable');
      }

      // Create search input if searchable
      if(instance._settings.searchable)
      {
        var searchInput = Utils.findOrCreate(instance._data.content, '.search-input', function()
        {
          return $('<input>',
          {
            type: 'text',
            class: 'search-input',
            placeholder: instance._settings.placeholder || instance._data.input.attr('placeholder')
          });
        });
        if(!searchInput.attr('placeholder'))
        {
          searchInput.attr('placeholder', instance._settings.placeholder || instance._data.input.attr('placeholder'));
        }
        instance._data.searchInput = searchInput;
      }
      else
      {
        instance._element.attr('tabindex', '0');
      }

      // Initialize items first (needed to find items by value)
      if(instance._settings.items && Array.isArray(instance._settings.items))
      {
        // Clear existing HTML items when items are provided via array
        instance._data.menu.empty();
        
        // Remove loading/empty messages if they exist
        if(instance._data.loadingMessage)
        {
          instance._data.loadingMessage.remove();
          instance._data.loadingMessage = null;
        }
        if(instance._data.emptyMessage)
        {
          instance._data.emptyMessage.remove();
          instance._data.emptyMessage = null;
        }
        
        instance._settings.items.forEach(function(item)
        {
          var itemEl = DropdownAPI._createItem(instance, item);
          if(itemEl)
          {
            instance._data.menu.append(itemEl);
          }
        });
      }

      // Setup event handlers
      DropdownAPI._setupEventHandlers(instance);

      // Initialize display
      DropdownAPI._updateDisplay(instance);
      DropdownAPI._updateActionButton(instance);
    },

    _setupEventHandlers: function(instance)
    {
      var element = instance._element;
      var menu = instance._data.menu;
      var content = instance._data.content;
      var searchInput = instance._data.searchInput;
      var isSearchable = instance._settings.searchable === true;

      // Remove old handlers
      if(searchInput)
      {
        searchInput.off('input.dropdown keydown.dropdown focus.dropdown');
      }
      element.off('mousedown.dropdown focus.dropdown keydown.dropdown mouseup.dropdown mouseleave.dropdown');
      content.off('click.dropdown');

      // Search input events (only if searchable)
      if(isSearchable && searchInput)
      {
        searchInput.on('input.dropdown', function()
        {
          var value = $(this).val() || '';
          DropdownAPI._updateActionButton(instance);

          if(element.hasClass('active'))
          {
            if(value.length >= instance._settings.minQueryLength)
            {
              menu.addClass('active');
              if(instance._settings.loadItems)
              {
                DropdownAPI._loadItemsIfNeeded(instance, value);
              }
              else
              {
                DropdownAPI._filterItems(instance, value);
              }
            }
            else
            {
              menu.removeClass('active');
            }
          }
          else
          {
            menu.removeClass('active');
          }
        });

        searchInput.on('focus.dropdown', function()
        {
          DropdownAPI.openDropdown(instance);
          DropdownAPI._updateActionButton(instance);
          DropdownAPI._openMenu(instance);
        });

        searchInput.on('keydown.dropdown', function(e)
        {
          var visibleItems = menu.find('.item:not(.filtered):not(.empty-message):not(.loading-message)');

          if(e.keyCode === 38)
          {
            if(!element.hasClass('active'))
            {
              DropdownAPI.openDropdown(instance);
              DropdownAPI._openMenu(instance);
              return;
            }
            e.preventDefault();
            instance._data.highlightedIndex = Math.max(-1, instance._data.highlightedIndex - 1);
            visibleItems.removeClass('highlighted');
            if(instance._data.highlightedIndex >= 0)
            {
              visibleItems.eq(instance._data.highlightedIndex).addClass('highlighted');
            }
          }
          else if(e.keyCode === 40)
          {
            if(!element.hasClass('active'))
            {
              DropdownAPI.openDropdown(instance);
              DropdownAPI._openMenu(instance);
              return;
            }
            e.preventDefault();
            instance._data.highlightedIndex = Math.min(visibleItems.length - 1, instance._data.highlightedIndex + 1);
            visibleItems.removeClass('highlighted');
            if(instance._data.highlightedIndex >= 0)
            {
              visibleItems.eq(instance._data.highlightedIndex).addClass('highlighted');
            }
          }
          else if(e.keyCode === 13)
          {
            e.preventDefault();
            if(element.hasClass('active'))
            {
              if(instance._data.highlightedIndex >= 0 && visibleItems.length > 0)
              {
                visibleItems.eq(instance._data.highlightedIndex).click();
              }
            }
            else
            {
              DropdownAPI.openDropdown(instance);
              DropdownAPI._openMenu(instance);
            }
          }
          else if(e.keyCode === 27)
          {
            e.preventDefault();
            DropdownAPI.closeMenu(instance);
          }
        });
      }

      // Element click handlers
      element.on('mousedown.dropdown', function(e)
      {
        if($(e.target).closest('.content .tag').length)
        {
          e.preventDefault();
          return;
        }
        if(Utils.isActionButtonClick(element, e) && element.hasClass('clear'))
        {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if(!element.hasClass('active'))
        {
          DropdownAPI.openDropdown(instance);
        }
      });

      element.on('focus.dropdown', function()
      {
        if(!element.hasClass('active'))
        {
          DropdownAPI.openDropdown(instance);
        }
      });

      if(!isSearchable)
      {
        element.on('keydown.dropdown', function(e)
        {
          var visibleItems = menu.find('.item:not(.filtered):not(.empty-message):not(.loading-message)');

          if(e.keyCode === 38)
          {
            if(!element.hasClass('active'))
            {
              DropdownAPI.openDropdown(instance);
              return;
            }
            e.preventDefault();
            instance._data.highlightedIndex = Math.max(-1, instance._data.highlightedIndex - 1);
            visibleItems.removeClass('highlighted');
            if(instance._data.highlightedIndex >= 0)
            {
              visibleItems.eq(instance._data.highlightedIndex).addClass('highlighted');
            }
          }
          else if(e.keyCode === 40)
          {
            if(!element.hasClass('active'))
            {
              DropdownAPI.openDropdown(instance);
              return;
            }
            e.preventDefault();
            instance._data.highlightedIndex = Math.min(visibleItems.length - 1, instance._data.highlightedIndex + 1);
            visibleItems.removeClass('highlighted');
            if(instance._data.highlightedIndex >= 0)
            {
              visibleItems.eq(instance._data.highlightedIndex).addClass('highlighted');
            }
          }
          else if(e.keyCode === 13)
          {
            e.preventDefault();
            if(element.hasClass('active'))
            {
              if(instance._data.highlightedIndex >= 0 && visibleItems.length > 0)
              {
                visibleItems.eq(instance._data.highlightedIndex).click();
              }
              else
              {
                DropdownAPI.openDropdown(instance);
              }
            }
            else
            {
              DropdownAPI.openDropdown(instance);
            }
          }
          else if(e.keyCode === 27)
          {
            e.preventDefault();
            DropdownAPI.closeMenu(instance);
            element.blur();
          }
        });
      }

      // Action button handlers
      element.on('mousedown.dropdown', function(e)
      {
        if(Utils.isActionButtonClick(element, e))
        {
          e.preventDefault();
          e.stopPropagation();
          element.addClass('pressing');
          instance._data.isPressingActionButton = true;
        }
      });

      element.on('mouseup.dropdown', function(e)
      {
        if(instance._data.isPressingActionButton)
        {
          e.preventDefault();
          e.stopPropagation();
          element.removeClass('pressing');
          instance._data.isPressingActionButton = false;

          if(element.hasClass('clear'))
          {
            DropdownAPI._setValues(instance, []);
            if(isSearchable && searchInput)
            {
              searchInput.val('');
            }
            DropdownAPI._updateDisplay(instance);
            DropdownAPI._updateActionButton(instance);

            if(element.hasClass('active'))
            {
              var query = isSearchable && searchInput ? (searchInput.val() || '') : '';
              DropdownAPI._filterItems(instance, query);
            }
          }
        }
      });

      element.on('mouseleave.dropdown', function(e)
      {
        if(instance._data.isPressingActionButton)
        {
          element.removeClass('pressing');
          instance._data.isPressingActionButton = false;
        }
      });

      // Item handlers
      DropdownAPI._bindItemHandlers(instance);
    },

    _getValues: function(instance)
    {
      var inputValue = instance._data.input.val() || '';
      var isMultiple = instance._settings.multiple;
      
      if(!inputValue)
      {
        return [];
      }
      
      if(isMultiple)
      {
        var separator = instance._settings.separator || ',';
        return inputValue.split(separator).map(function(v)
        {
          return v.trim();
        }).filter(function(v)
        {
          return v;
        });
      }
      else
      {
        return [inputValue.trim()].filter(function(v)
        {
          return v;
        });
      }
    },

    _setValues: function(instance, values)
    {
      var isMultiple = instance._settings.multiple;
 
      if(!values || values.length === 0)
      {
        if(Utils.setValueIfDifferent(instance._data.input, ''))
        {
          Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
        }
        return;
      }

      var str = values[0] || '';     
      if(isMultiple)
      {
        var separator = instance._settings.separator || ',';
        var escapeSeparator = Array.from(separator, ch => `&#${ch.codePointAt(0)};`).join('');
        str = values.map(value => encodeURIComponent(value.trim().replace(separator, escapeSeparator))).join(separator);
      }
        
      if(Utils.setValueIfDifferent(instance._data.input, str))
      {
        Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
      }
    },

    _getItemsFromValues: function(instance)
    {
      var values = DropdownAPI._getValues(instance);
      var items = [];
      
      for(var i = 0; i < values.length; i++)
      {
        var value = values[i];
        var foundItem = DropdownAPI._findItemByValue(instance, value);
        if(foundItem)
        {
          items.push(foundItem);
        }
        else
        {
          // Fallback: use value as both value and text if item not found
          items.push(
          {
            value: value,
            text: value
          });
        }
      }
      
      return items;
    },

    _findItemByValue: function(instance, value)
    {
      var normalizedValue = (value || '').toString().trim();
      if(!normalizedValue)
      {
        return null;
      }

      // Search in DOM items
      var items = instance._data.menu.find('.item:not(.empty-message):not(.loading-message)');
      var foundItemEl = null;

      items.each(function()
      {
        var itemEl = $(this);
        var itemValue = itemEl.attr('data-value') || itemEl.attr('data-value') || '';
        if(itemValue.toString().trim() === normalizedValue)
        {
          foundItemEl = itemEl;
          return false; // Break loop
        }
      });

      if(foundItemEl)
      {
        return {
          value: foundItemEl.attr('data-value') || foundItemEl.attr('data-value') || foundItemEl.text(),
          text: foundItemEl.text()
        };
      }

      return null;
    },

    _createItem: function(instance, item)
    {
      var createItemFn = instance._settings.createItem || function(item)
      {
        var itemEl;
        if(typeof item === 'string')
        {
          itemEl = $('<div>',
          {
            class: 'item',
            'data-value': item,
            text: item
          });
        }
        else if(typeof item === 'object' && item !== null)
        {
          if(item instanceof jQuery || item.nodeType)
          {
            itemEl = $(item);
            if(!itemEl.hasClass('item'))
            {
              itemEl.addClass('item');
            }
            if(!itemEl.attr('data-value') && item.value)
            {
              itemEl.attr('data-value', item.value);
            }
          }
          else
          {
            itemEl = $('<div>',
            {
              class: 'item',
              'data-value': item.value || item.text || '',
              text: item.text || item.value || ''
            });
          }
        }
        return itemEl;
      };
      return createItemFn(item);
    },

    _bindItemHandlers: function(instance)
    {
      var element = instance._element;
      var items = instance._data.menu.find('.item:not(.empty-message):not(.loading-message)');
      var isSearchable = instance._settings.searchable;
      var isMultiple = instance._settings.multiple;
      var searchInput = instance._data.searchInput;

      items.off('click.dropdown-item');
      items.on('click.dropdown-item', function(e)
      {
        e.preventDefault();
        e.stopPropagation();

        var itemEl = $(this);
        var value = itemEl.attr('data-value');
        var text = itemEl.text();

        DropdownAPI._addSelection(instance, value, text);

        if(isMultiple)
        {
          if(isSearchable && searchInput)
          {
            searchInput.val('');
            if(element.hasClass('active'))
            {
              searchInput.focus();
            }
          }
        }
        else
        {
          DropdownAPI.closeMenu(instance);
        }
      });
    },

    _updateActionButton: function(instance)
    {
      var values = DropdownAPI._getValues(instance);
      var hasValue = values.length > 0;

      instance._element.removeClass('clear arrow action-button');

      if(hasValue && instance._element.hasClass('clearable'))
      {
        instance._element.addClass('action-button clear');
      }
      else
      {
        instance._element.addClass('action-button arrow');
        if(instance._element.hasClass('active'))
        {
          instance._element.addClass('rotated');
        }
        else
        {
          instance._element.removeClass('rotated');
        }
      }
    },

    _showLoadingMessage: function(instance)
    {
      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
      if(instance._data.emptyMessage)
      {
        instance._data.emptyMessage.remove();
        instance._data.emptyMessage = null;
      }

      instance._data.loadingMessage = $('<div>',
      {
        class: 'item loading-message',
        text: labels.dropdown.loading
      });
      instance._data.menu.append(instance._data.loadingMessage);
    },

    _hideLoadingMessage: function(instance)
    {
      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
    },

    _updateEmptyMessage: function(instance)
    {
      var visibleItems = instance._data.menu.find('.item:not(.filtered):not(.empty-message):not(.loading-message)');

      if(visibleItems.length === 0)
      {
        if(instance._data.loadingMessage)
        {
          if(instance._data.emptyMessage)
          {
            instance._data.emptyMessage.remove();
            instance._data.emptyMessage = null;
          }
          return;
        }

        if(!instance._data.emptyMessage)
        {
          instance._data.emptyMessage = $('<div>',
          {
            class: 'item empty-message',
            text: labels.dropdown.noOptions
          });
          instance._data.menu.append(instance._data.emptyMessage);
        }
      }
      else
      {
        if(instance._data.emptyMessage)
        {
          instance._data.emptyMessage.remove();
          instance._data.emptyMessage = null;
        }
      }
    },

    _loadItemsIfNeeded: function(instance, query)
    {
      var isSearchable = instance._settings.searchable === true;

      if(!instance._settings.loadItems || typeof instance._settings.loadItems !== 'function')
      {
        return;
      }

      query = query || '';

      if(isSearchable && query.length < instance._settings.minQueryLength)
      {
        return;
      }

      if(instance._data.lastLoadQuery === query)
      {
        return;
      }

      instance._data.lastLoadQuery = query;

      instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').remove();
      DropdownAPI._showLoadingMessage(instance);

      instance._settings.loadItems.call(instance._data.input[0], query, function(newItems)
      {
        DropdownAPI._hideLoadingMessage(instance);

        if(Array.isArray(newItems))
        {
          instance._data.menu.empty();

          newItems.forEach(function(item)
          {
            var itemEl = DropdownAPI._createItem(instance, item);
            if(item)
            {
              instance._data.menu.append(itemEl);
            }
          });

          DropdownAPI._bindItemHandlers(instance);
          DropdownAPI._filterItems(instance, query);
        }
        else
        {
          DropdownAPI._updateEmptyMessage(instance);
        }
      });
    },

    _isItemSelected: function(instance, itemValue)
    {
      if(!instance._settings.multiple)
      {
        return false;
      }

      var normalizedValue = (itemValue || '').toString().trim().toLowerCase();
      var values = DropdownAPI._getValues(instance);

      for(var i = 0; i < values.length; i++)
      {
        var existingNormalizedValue = (values[i] || '').toString().trim().toLowerCase();
        if(existingNormalizedValue === normalizedValue)
        {
          return true;
        }
      }
      return false;
    },

    _filterItems: function(instance, query)
    {
      var items = instance._data.menu.find('.item:not(.empty-message):not(.loading-message)');
      var searchQuery = (query || '').toLowerCase().trim();

      items.each(function()
      {
        var itemEl = $(this);
        var itemValue = itemEl.attr('data-value');
        var itemText = itemEl.text() || '';
        var text = itemText.toLowerCase();
        var isSearchable = instance._settings.searchable === true;

        var matchesQuery = !isSearchable || searchQuery === '' || text.indexOf(searchQuery) > -1;
        var isSelected = DropdownAPI._isItemSelected(instance, itemValue);

        if(!matchesQuery || isSelected)
        {
          itemEl.addClass('filtered');
          itemEl.removeClass('highlighted');
        }
        else
        {
          itemEl.removeClass('filtered');
        }
      });

      DropdownAPI._updateEmptyMessage(instance);
    },

    _addSelection: function(instance, value, text)
    {
      var isSearchable = instance._settings.searchable === true;
      var isMultiple = instance._settings.multiple;
      var values = DropdownAPI._getValues(instance);

      var found = false;
      var foundText = text || value;
      instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
      {
        var itemEl = $(this);
        if(itemEl.attr('data-value') === value || itemEl.text() === value)
        {
          found = true;
          foundText = itemEl.text();
          return false;
        }
      });

      if(!found)
      {
        return;
      }

      if(isMultiple)
      {
        var normalizedValue = (value || '').toString().trim().toLowerCase();

        var alreadyExists = false;
        for(var i = 0; i < values.length; i++)
        {
          var existingNormalizedValue = (values[i] || '').toString().trim().toLowerCase();
          if(existingNormalizedValue === normalizedValue)
          {
            alreadyExists = true;
            break;
          }
        }
        
        if(alreadyExists)
        {
          return;
        }
        
        values.push(value);
        DropdownAPI._setValues(instance, values);

        if(instance._element.hasClass('active'))
        {
          DropdownAPI._filterItems(instance, isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '');
        }
      }
      else
      {
        DropdownAPI._setValues(instance, [value]);
        DropdownAPI.closeMenu(instance);
      }

      DropdownAPI._updateDisplay(instance);
      DropdownAPI._updateActionButton(instance);
    },

    _removeSelection: function(instance, value)
    {
      var values = DropdownAPI._getValues(instance);
      var selectedItems = DropdownAPI._getItemsFromValues(instance);
      var isSearchable = instance._settings.searchable === true;
      var normalizedValue = (value || '').toString().trim().toLowerCase();

      var tag = instance._data.content.find('.tag').filter(function()
      {
        var tagValue = $(this).attr('data-value');
        var tagNormalizedValue = (tagValue || '').toString().trim().toLowerCase();
        return tagNormalizedValue === normalizedValue;
      });

      var index = -1;
      for(var i = 0; i < values.length; i++)
      {
        var existingValue = (values[i] || '').toString().trim().toLowerCase();
        var existingText = (selectedItems[i] ? (selectedItems[i].text || values[i] || '') : '').toString().trim().toLowerCase();

        if(existingValue === normalizedValue || existingText === normalizedValue)
        {
          index = i;
          break;
        }
      }

      if(index > -1)
      {
        if(tag.length > 0)
        {
          tag.addClass('tag-exit');

          values.splice(index, 1);
          DropdownAPI._setValues(instance, values);
          Utils.callEvent(instance._element, 'deselect', instance._settings.onDeselect, instance, value);

          setTimeout(function()
          {
            tag.remove();
            DropdownAPI._updateDisplay(instance);
            DropdownAPI._updateActionButton(instance);

            if(instance._element.hasClass('active'))
            {
              DropdownAPI._filterItems(instance, isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '');
            } 
          }, 200);
        }
        else
        {
          values.splice(index, 1);
          DropdownAPI._setValues(instance, values);
          Utils.callEvent(instance._element, 'deselect', instance._settings.onDeselect, instance, value);
          DropdownAPI._updateDisplay(instance);
          DropdownAPI._updateActionButton(instance);

          if(instance._element.hasClass('active'))
          {
            DropdownAPI._filterItems(instance, isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '');
          }
        }
      }

      return instance;
    },

    _updateDisplay: function(instance)
    {
      var selectedItems = DropdownAPI._getItemsFromValues(instance);
      var isSearchable = instance._settings.searchable === true;
      var isMultiple = instance._settings.multiple;

      if(isSearchable && instance._data.searchInput)
      {
        instance._data.searchInput.detach();
      }

      var existingValues = [];
      var tagsToKeep = $();
      instance._data.content.find('.tag').each(function()
      {
        var tag = $(this);
        if(tag.hasClass('tag-exit'))
        {
          tagsToKeep = tagsToKeep.add(tag);
        }
        else
        {
          existingValues.push(tag.attr('data-value'));
        }
      });

      instance._data.content.empty();
      instance._data.content.append(tagsToKeep);

      var placeholder = instance._settings.placeholder || instance._data.input.attr('placeholder');

      if(isMultiple)
      {
        selectedItems.forEach(function(item)
        {
          var isNew = existingValues.indexOf(item.value) === -1;
          var tag = $('<span>',
          {
            class: isNew ? 'tag tag-enter' : 'tag',
            html: '<span>' + item.text + '</span><span class="remove"><i class="fas fa-times"></i></span>'
          });
          tag.attr('data-value', item.value);
          instance._data.content.append(tag);

          if(isNew)
          {
            setTimeout(function()
            {
              tag.removeClass('tag-enter');
            }, 200);
          }
        });

        var isOpen = instance._element.hasClass('active');

        if(isOpen && isSearchable && instance._data.searchInput)
        {
          if(!instance._data.searchInput.parent().is(instance._data.content))
          {
            instance._data.content.append(instance._data.searchInput);
          }
          instance._data.searchInput.show();
        }
        else
        {
          if(isSearchable && instance._data.searchInput)
          {
            instance._data.searchInput.hide();
            if(instance._data.searchInput.parent().is(instance._data.content))
            {
              instance._data.searchInput.detach();
            }
          }
          if(selectedItems.length === 0)
          {
            if(instance._settings.renderContent)
            {
              var rendered = instance._settings.renderContent.call(instance._data.input[0], null, placeholder);
              if(rendered !== undefined && rendered !== null)
              {
                if(typeof rendered === 'string')
                {
                  instance._data.content.html(rendered);
                }
                else if(rendered instanceof jQuery)
                {
                  instance._data.content.empty().append(rendered);
                }
                else
                {
                  instance._data.content.text(placeholder);
                }
              }
              else
              {
                instance._data.content.text(placeholder);
              }
            }
            else
            {
              instance._data.content.text(placeholder);
            }
            instance._data.content.removeClass('has-selection');
          }
          else
          {
            if(selectedItems.length > 0)
            {
              if(instance._settings.renderContent && !isOpen)
              {
                var rendered = instance._settings.renderContent.call(instance._data.input[0], selectedItems, placeholder);
                if(rendered !== undefined && rendered !== null)
                {
                  if(typeof rendered === 'string')
                  {
                    instance._data.content.html(rendered);
                  }
                  else if(rendered instanceof jQuery)
                  {
                    instance._data.content.empty().append(rendered);
                  }
                }
              }
              instance._data.content.addClass('has-selection');
            }
          }
        }

        instance._data.content.off('click', '.tag');
        instance._data.content.on('click', '.tag', function(e)
        {
          e.stopPropagation();
          var tag = $(this).closest('.tag');
          var value = tag.attr('data-value');
          DropdownAPI._removeSelection(instance, value);
          if(instance._element.hasClass('active') && isSearchable && instance._data.searchInput)
          {
            instance._data.searchInput.focus();
          }
        });

        if(selectedItems.length > 0)
        {
          instance._data.content.addClass('has-selection');
        }
        else if(!isOpen)
        {
          instance._data.content.removeClass('has-selection');
        }
      }
      else
      {
        var isOpen = instance._element.hasClass('active');

        if(selectedItems.length > 0)
        {
          var selectedItem = selectedItems[0];
          if(!isOpen)
          {
            if(instance._settings.renderContent)
            {
              var rendered = instance._settings.renderContent.call(instance._data.input[0], selectedItem, placeholder);
              if(rendered !== undefined && rendered !== null)
              {
                if(typeof rendered === 'string')
                {
                  instance._data.content.html(rendered);
                }
                else if(rendered instanceof jQuery)
                {
                  instance._data.content.empty().append(rendered);
                }
                else
                {
                  instance._data.content.text(selectedItem.text);
                }
              }
              else
              {
                instance._data.content.text(selectedItem.text);
              }
            }
            else
            {
              instance._data.content.text(selectedItem.text);
            }
            instance._data.content.addClass('has-selection');
            if(isSearchable && instance._data.searchInput)
            {
              instance._data.searchInput.hide();
              if(instance._data.searchInput.parent().is(instance._data.content))
              {
                instance._data.searchInput.detach();
              }
            }
          }
          else
          {
            if(isSearchable && instance._data.searchInput)
            {
              if(!instance._data.searchInput.parent().is(instance._data.content))
              {
                instance._data.content.append(instance._data.searchInput);
              }
              instance._data.searchInput.show();
            }
            else
            {
              if(instance._settings.renderContent)
              {
                var rendered = instance._settings.renderContent.call(instance._data.input[0], selectedItem, placeholder);
                if(rendered !== undefined && rendered !== null)
                {
                  if(typeof rendered === 'string')
                  {
                    instance._data.content.html(rendered);
                  }
                  else if(rendered instanceof jQuery)
                  {
                    instance._data.content.empty().append(rendered);
                  }
                  else
                  {
                    instance._data.content.text(selectedItem.text);
                  }
                }
                else
                {
                  instance._data.content.text(selectedItem.text);
                }
              }
              else
              {
                instance._data.content.text(selectedItem.text);
              }
            }
          }
        }
        else
        {
          if(!isOpen)
          {
            if(instance._settings.renderContent)
            {
              var rendered = instance._settings.renderContent.call(instance._data.input[0], null, placeholder);
              if(rendered !== undefined && rendered !== null)
              {
                if(typeof rendered === 'string')
                {
                  instance._data.content.html(rendered);
                }
                else if(rendered instanceof jQuery)
                {
                  instance._data.content.empty().append(rendered);
                }
                else
                {
                  instance._data.content.text(placeholder);
                }
              }
              else
              {
                instance._data.content.text(placeholder);
              }
            }
            else
            {
              instance._data.content.text(placeholder);
            }
            instance._data.content.removeClass('has-selection');
            if(isSearchable && instance._data.searchInput)
            {
              instance._data.searchInput.hide();
              if(instance._data.searchInput.parent().is(instance._data.content))
              {
                instance._data.searchInput.detach();
              }
            }
          }
          else
          {
            if(isSearchable && instance._data.searchInput)
            {
              if(!instance._data.searchInput.parent().is(instance._data.content))
              {
                instance._data.content.append(instance._data.searchInput);
              }
              instance._data.searchInput.show();
            }
          }
        }
      }

      if(isSearchable && instance._data.searchInput && !instance._data.searchInput.parent().length)
      {
        instance._element.append(instance._data.searchInput);
        instance._data.searchInput.hide();
      }
    },

    _openMenu: function(instance)
    {
      var isSearchable = instance._settings.searchable === true;

      if(!instance._element.hasClass('active'))
      {
        instance._data.menu.removeClass('active');
        return;
      }

      if(isSearchable && instance._data.searchInput)
      {
        var currentValue = instance._data.searchInput.val() || '';
        if(currentValue.length < instance._settings.minQueryLength)
        {
          instance._data.menu.removeClass('active');
          return;
        }
      }

      instance._data.menu.addClass('active');

      if(instance._settings.loadItems)
      {
        var query = isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
        DropdownAPI._loadItemsIfNeeded(instance, query);
      }
      else
      {
        var query = isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
        DropdownAPI._filterItems(instance, query);
      }
    },

    openDropdown: function(instance)
    {
      var isSearchable = instance._settings.searchable === true;

      if(instance._element.hasClass('active'))
      {
        return instance;
      }

      instance._element.addClass('active');
      DropdownAPI._updateDisplay(instance);
      DropdownAPI._updateActionButton(instance);

      if(!isSearchable)
      {
        DropdownAPI._openMenu(instance);
      }
      else if(instance._data.searchInput)
      {
        DropdownAPI._openMenu(instance);
        setTimeout(function()
        {
          instance._data.searchInput.focus();
        }, 0);
      }

      // Trigger onOpen callback
      Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);

      return instance;
    },

    closeMenu: function(instance)
    {
      if(!instance._element.hasClass('active'))
      {
        return instance;
      }

      instance._element.removeClass('active');
      instance._data.menu.removeClass('active');
      instance._data.highlightedIndex = -1;
      DropdownAPI._updateDisplay(instance);
      DropdownAPI._updateActionButton(instance);

      // Trigger onClose callback
      Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);

      return instance;
    },

    set: function(instance, value)
    {
      var isSearchable = instance._settings.searchable === true;
      var isMultiple = instance._settings.multiple;

      if(value === null || value === undefined || value === '' ||
        (Array.isArray(value) && value.length === 0))
      {
        DropdownAPI._setValues(instance, []);
        DropdownAPI._updateDisplay(instance);
        DropdownAPI._updateActionButton(instance);
        return instance;
      }

      var valuesToSet = [];

      if(isMultiple)
      {
        var valuesArray = Array.isArray(value) ? value : [value];

        for(var i = 0; i < valuesArray.length; i++)
        {
          var v = valuesArray[i];
          if(v === null || v === undefined || v === '')
          {
            continue;
          }
          
          valuesToSet.push(v);
        }
      }
      else
      {
        valuesToSet = [value];
      }

      DropdownAPI._setValues(instance, valuesToSet);
      DropdownAPI._updateDisplay(instance);
      DropdownAPI._updateActionButton(instance);
      return instance;
    },

    add: function(instance, value)
    {
      if(value === null || value === undefined || value === '')
      {
        return instance;
      }

      if(instance._settings.multiple)
      {
        var valuesToAdd = Array.isArray(value) ? value : [value];

        valuesToAdd.forEach(function(v)
        {
          if(v === null || v === undefined || v === '')
          {
            return;
          }

          var found = false;
          instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
          {
            var itemEl = $(this);
            if(itemEl.attr('data-value') === v)
            {
              var text = itemEl.text();
              DropdownAPI._addSelection(instance, v, text);
              found = true;
              return false;
            }
          });
        });
      }
      else
      {
        var found = false;
        instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
        {
          var itemEl = $(this);
          if(itemEl.attr('data-value') === value)
          {
            var text = itemEl.text();
            DropdownAPI._addSelection(instance, value, text);
            found = true;
            return false;
          }
        });
      }

      return instance;
    },

    remove: function(instance, value)
    {
      if(value === null || value === undefined || value === '')
      {
        return instance;
      }

      if(instance._settings.multiple)
      {
        var valuesToRemove = Array.isArray(value) ? value : [value];

        valuesToRemove.forEach(function(v)
        {
          if(v === null || v === undefined || v === '')
          {
            return;
          }
          DropdownAPI._removeSelection(instance, v);
        });
      }
      else
      {
        var normalizedValue = (value || '').toString().trim().toLowerCase();

        var values = DropdownAPI._getValues(instance);
        if(values.length > 0 && normalizedValue === (values[0] || '').toString().trim().toLowerCase())
        {
          DropdownAPI._removeSelection(instance, value);
        }
      }

      return instance;
    },

    clear: function(instance)
    {
      var isSearchable = instance._settings.searchable === true;

      DropdownAPI._setValues(instance, []);
      if(isSearchable && instance._data.searchInput)
      {
        instance._data.searchInput.val('');
      }
      DropdownAPI._updateDisplay(instance);
      DropdownAPI.closeMenu(instance);
      return instance;
    },

    getItems: function(instance)
    {
      var items = [];
      instance._data.menu.find('.item:not(.empty-message):not(.loading-message)').each(function()
      {
        var itemEl = $(this);
        items.push(
        {
          value: itemEl.attr('data-value'),
          text: itemEl.text() || itemEl.attr('data-value') || ''
        });
      });
      return items;
    },

    setItems: function(instance, newItems)
    {
      var isSearchable = instance._settings.searchable === true;

      if(!Array.isArray(newItems))
      {
        return instance;
      }

      instance._settings.items = [];
      instance._data.menu.empty();

      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
      if(instance._data.emptyMessage)
      {
        instance._data.emptyMessage.remove();
        instance._data.emptyMessage = null;
      }

      newItems.forEach(function(item)
      {
        var itemEl = DropdownAPI._createItem(instance, item);
        if(itemEl)
        {
          instance._settings.items.push(item);
          instance._data.menu.append(itemEl);
        }
      });

      DropdownAPI._bindItemHandlers(instance);

      if(instance._element.hasClass('active'))
      {
        var currentQuery = isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
        if(isSearchable)
        {
          DropdownAPI._filterItems(instance, currentQuery);
        }
      }

      return instance;
    },

    addItem: function(instance, item)
    {
      var isSearchable = instance._settings.searchable === true;

      if(!instance._settings.items)
      {
        instance._settings.items = [];
      }

      var itemEl = DropdownAPI._createItem(instance, item);
      if(item)
      {
        instance._settings.items.push(item);
        instance._data.menu.append(itemEl);
        DropdownAPI._bindItemHandlers(instance);

        if(instance._element.hasClass('active'))
        {
          var currentQuery = isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
          if(isSearchable)
          {
            DropdownAPI._filterItems(instance, currentQuery);
          }
        }
      }

      return instance;
    },

    removeItem: function(instance, value)
    {
      var isSearchable = instance._settings.searchable === true;

      if(!instance._settings.items)
      {
        return instance;
      }

      // Remove from settings
      instance._settings.items = instance._settings.items.filter(function(item)
      {
        var itemValue = (typeof item === 'object' && item.value !== undefined) ? item.value : item;
        return itemValue !== value;
      });

      // Remove from DOM
      var itemEl = instance._data.menu.find('.item').filter(function()
      {
        return $(this).attr('data-value') === value;
      });

      if(itemEl.length > 0)
      {
        itemEl.remove();

        if(instance._element.hasClass('active'))
        {
          var currentQuery = isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
          if(isSearchable)
          {
            DropdownAPI._filterItems(instance, currentQuery);
          }
        }
      }

      return instance;
    },

    clearItems: function(instance)
    {
      var isSearchable = instance._settings.searchable === true;

      instance._settings.items = [];

      instance._data.menu.empty();

      if(instance._data.loadingMessage)
      {
        instance._data.loadingMessage.remove();
        instance._data.loadingMessage = null;
      }
      if(instance._data.emptyMessage)
      {
        instance._data.emptyMessage.remove();
        instance._data.emptyMessage = null;
      }

      if(instance._element.hasClass('active'))
      {
        var currentQuery = isSearchable && instance._data.searchInput ? (instance._data.searchInput.val() || '') : '';
        if(isSearchable)
        {
          DropdownAPI._filterItems(instance, currentQuery);
        }
      }

      return instance;
    },

    destroy: function(instance)
    {
      instance._element.off('.dropdown');
      instance._element.removeData('dropdown-api');
      return instance;
    }
  };

  $(document).on('click.dropdown', function(e)
  {
    $('.ui.input.dropdown').each(function()
    {
      var element = $(this);
      var instance = element.data('dropdown-api');
      if(instance && instance._element.hasClass('active'))
      {
        if(!element.is(e.target) && element.has(e.target).length === 0)
        {
          DropdownAPI.closeMenu(instance);
        }
      }
    });
  });

  $.fn.dropdown = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('dropdown-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return DropdownAPI.setup(elm, options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      val: function(value)
      {
        if(arguments.length === 0)
        {
          // Getter - return first item's value
          return api[0].val();
        }
        else
        {
          // Setter - set value on all items
          for (var i = 0; i < api.length; i++)
          {
            var item = api[i];
            item.val(value);
          }
          return this;
        }
      },
      get: function()
      {
        return api[0].get();
      },
      set: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.set(value);
        }
        return this;
      },
      select: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.select(value);
        }
        return this;
      },
      deselect: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.deselect(value);
        }
        return this;
      },
      clear: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.clear();
        }
        return this;
      },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      getItems: function()
      {
        return api[0].getItems();
      },
      setItems: function(newItems)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.setItems(newItems);
        }
        return this;
      },
      addItem: function(item)
      {
        for (var i = 0; i < api.length; i++)
        {
          var apiItem = api[i];
          apiItem.addItem(item);
        }
        return this;
      },
      removeItem: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var apiItem = api[i];
          apiItem.removeItem(value);
        }
        return this;
      },
      clearItems: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.clearItems();
        }
        return this;
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  var DateTimePickerAPI = {
    // Constants shared across all instances
    _constants:
    {
      REFERENCE_DATE: new Date(1970, 0, 1, 0, 0, 0, 0),
      MS_PER_DAY: 24 * 60 * 60 * 1000,
      MS_PER_HOUR: 60 * 60 * 1000,
      MS_PER_MINUTE: 60 * 1000,
      MS_PER_SECOND: 1000
    },

    setup: function(element, type, options)
    {
      element = Utils.toElement(element);

      // Validate type-specific class and tag type
      var expectedClass = type === 'datetime' ? 'datetimepicker' : (type === 'date' ? 'datepicker' : 'timepicker');
      
      Utils.requireType(element, 'div', 'DateTimePicker');
      Utils.requireClasses(element, ['ui', 'input', expectedClass], 'DateTimePicker');

      // Check if already initialized
      var apiKey = type + 'picker-api';
      if(element.data(apiKey))
      {
        var instance = element.data(apiKey);
        if(Utils.isObject(options))
          DateTimePickerAPI._init(instance, options);
        return instance;
      }

      // Find or create input element
      var inputType = type === 'datetime' ? 'datetime-local' : (type === 'date' ? 'date' : 'time');
      var inputEl = Utils.findOrCreate(element, 'input[type="' + inputType + '"]', function()
      {
        return $('<input>',
        {
          type: inputType
        });
      });

      // Create calendar for date/datetime
      var calendarEl = null;
      if(type === 'date' || type === 'datetime')
      {
        calendarEl = Utils.findOrCreate(element, '.calendar', function()
        {
          return $('<div>',
          {
            class: 'calendar'
          });
        });
      }

      // Create time selector for time/datetime
      var timeSelectorEl = null;
      if(type === 'time' || type === 'datetime')
      {
        timeSelectorEl = Utils.findOrCreate(element, '.time-selector', function()
        {
          return $('<div>',
          {
            class: 'time-selector'
          });
        });
      }

      var instance = {
        _settings:
        {},
        _data:
        {
          type: type,
          input: inputEl,
          calendar: calendarEl,
          timeSelector: timeSelectorEl,
          hourWheel: null,
          minuteWheel: null,
          secondWheel: null,
          value: null,
          selected: null,
          needsSeconds: false,
          needsMinutes: false,
          needsHours: false,
          stepMillisecondsBase: DateTimePickerAPI._constants.REFERENCE_DATE.getTime(),
          stepMilliseconds: DateTimePickerAPI._constants.MS_PER_MINUTE,
          minMilliseconds: null,
          maxMilliseconds: null,
          isPressingActionButton: false
        },
        _events:
        {},
        _element: element,
        elm: function()
        {
          return instance._element[0];
        },
        val: function(value)
        {
          if(arguments.length === 0)
          {
            // Getter
            return DateTimePickerAPI._valueToString(instance, instance._data.value);
          }
          else
          {
            // Setter
            DateTimePickerAPI._setValueSafe(instance, value);
            return instance;
          }
        },
        get: function()
        {
          return DateTimePickerAPI._valueToString(instance, instance._data.value);
        },
        set: function(val)
        {
          DateTimePickerAPI._setValueSafe(instance, val);
          return instance;
        },
        clear: function()
        {
          instance._data.value = null;
          if(Utils.setValueIfDifferent(instance._data.input, ''))
          {
            DateTimePickerAPI._updateActionButton(instance);
            Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
          }
          return instance;
        },
        open: function()
        {
          DateTimePickerAPI._openPicker(instance);
          return instance;
        },
        close: function()
        {
          DateTimePickerAPI._closePicker(instance);
          return instance;
        },
        isOpen: function()
        {
          return instance._element.hasClass('active');
        },
        onCheckDayIsValid: function(callback)
        {
          instance._settings.onCheckDayIsValid = callback;
          return instance;
        },
        onDateSelect: function(callback)
        {
          instance._settings.onDateSelect = callback;
          return instance;
        },
        onTimeSelect: function(callback)
        {
          instance._settings.onTimeSelect = callback;
          return instance;
        },
        onOpen: function(callback)
        {
          instance._settings.onOpen = callback;
          return instance;
        },
        onClose: function(callback)
        {
          instance._settings.onClose = callback;
          return instance;
        },
        onBeforeValidate: function(callback)
        {
          instance._settings.onBeforeValidate = callback;
          return instance;
        },
        onChange: function(callback)
        {
          instance._settings.onChange = callback;
          return instance;
        },
        refresh: function(newOptions)
        {
          DateTimePickerAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));

          // Update field view
          DateTimePickerAPI._applyValueToField(instance);
          DateTimePickerAPI._updateActionButton(instance);

          // Update calendar/time selector if open
          if(instance._element.hasClass('active'))
          {
            var calendar = instance._data.calendar;
            var timeSelector = instance._data.timeSelector;

            if(calendar && calendar.hasClass('active'))
            {
              DateTimePickerAPI._buildCalendar(instance);
            }
            else if(timeSelector && timeSelector.hasClass('active'))
            {
              DateTimePickerAPI._updateWheelsFromInput(instance);
            }
          }

          return instance;
        }
      };

      element.data(apiKey, instance);
      DateTimePickerAPI._init(instance, options);
      return instance;
    },

    _formatTwoDigits: function(num)
    {
      return num < 10 ? '0' + num : num.toString();
    },

    _parseValueToMilliseconds: function(instance, valueStr)
    {
      if(!valueStr) return null;

      var type = instance._data.type;

      if(type === 'datetime')
      {
        var date = new Date(valueStr);
        return !isNaN(date.getTime()) ? date.getTime() : null;
      }
      else if(type === 'date')
      {
        var parts = valueStr.split('-');
        if(parts.length >= 3)
        {
          var year = parseInt(parts[0], 10);
          var month = parseInt(parts[1], 10) - 1;
          var day = parseInt(parts[2], 10);
          return new Date(year, month, day, 0, 0, 0, 0).getTime();
        }
        return null;
      }
      else if(type === 'time')
      {
        var parts = valueStr.split(':');
        if(parts.length >= 2)
        {
          var hour = parseInt(parts[0], 10) || 0;
          var minute = parseInt(parts[1], 10) || 0;
          var second = parts.length >= 3 ? (parseInt(parts[2], 10) || 0) : 0;
          var REFERENCE_DATE = DateTimePickerAPI._constants.REFERENCE_DATE;
          return new Date(REFERENCE_DATE.getFullYear(), REFERENCE_DATE.getMonth(), REFERENCE_DATE.getDate(), hour, minute, second, 0).getTime();
        }
        return null;
      }
      return null;
    },

    _updateRules: function(instance)
    {
      // Calculate stepSeconds
      // Check instance._settings first, then fall back to HTML attribute
      var type = instance._data.type;

      var stepValue = (instance._settings.step !== undefined && instance._settings.step !== null) ? instance._settings.step : instance._data.input.attr('step');
      if(stepValue)
      {
        var step = parseFloat(stepValue);
        if(!isNaN(step) && step > 0)
        {
          if(type === 'date')
          {
            instance._data.stepMilliseconds = Math.max(1, Math.round(step)) * DateTimePickerAPI._constants.MS_PER_DAY;
          }
          else if(type === 'time' || type === 'datetime')
          {
            instance._data.stepMilliseconds = Math.max(1, Math.round(step)) * DateTimePickerAPI._constants.MS_PER_SECOND;
          }
        }
      }
      else
      {
        instance._data.stepMilliseconds = type === 'date' ? DateTimePickerAPI._constants.MS_PER_DAY : DateTimePickerAPI._constants.MS_PER_MINUTE;
      }

      // Parse min value - check instance._settings first, then fall back to HTML attribute
      var minValue = (instance._settings.min !== undefined && instance._settings.min !== null) ? instance._settings.min : instance._data.input.attr('min');
      instance._data.minMilliseconds = DateTimePickerAPI._parseValueToMilliseconds(instance, minValue);

      // Parse max value - check instance._settings first, then fall back to HTML attribute
      var maxValue = (instance._settings.max !== undefined && instance._settings.max !== null) ? instance._settings.max : instance._data.input.attr('max');
      instance._data.maxMilliseconds = DateTimePickerAPI._parseValueToMilliseconds(instance, maxValue);

      instance._data.needsHours = (instance._data.minMilliseconds % DateTimePickerAPI._constants.MS_PER_DAY !== 0) || (instance._data.stepMilliseconds % DateTimePickerAPI._constants.MS_PER_DAY !== 0);
      instance._data.needsMinutes = (instance._data.minMilliseconds % DateTimePickerAPI._constants.MS_PER_HOUR !== 0) || (instance._data.stepMilliseconds % DateTimePickerAPI._constants.MS_PER_HOUR !== 0);
      instance._data.needsSeconds = (instance._data.minMilliseconds % DateTimePickerAPI._constants.MS_PER_MINUTE !== 0) || (instance._data.stepMilliseconds % DateTimePickerAPI._constants.MS_PER_MINUTE !== 0);
      instance._data.stepMillisecondsBase = instance._data.minMilliseconds || DateTimePickerAPI._constants.REFERENCE_DATE.getTime();
    },

    _isValidMilliseconds: function(instance, inputMilliseconds)
    {
      if(isNaN(inputMilliseconds) || inputMilliseconds < 0) return false;
      if(instance._data.minMilliseconds !== null && inputMilliseconds < instance._data.minMilliseconds) return false;
      if(instance._data.maxMilliseconds !== null && inputMilliseconds > instance._data.maxMilliseconds) return false;
      return (inputMilliseconds - instance._data.stepMillisecondsBase) % instance._data.stepMilliseconds === 0;
    },

    _getClosestValidMilliseconds: function(instance, inputMilliseconds)
    {
      if(isNaN(inputMilliseconds) || inputMilliseconds < 0) return null;
      var closest = Math.round((inputMilliseconds - instance._data.stepMillisecondsBase) / instance._data.stepMilliseconds) * instance._data.stepMilliseconds + instance._data.stepMillisecondsBase;

      if(instance._data.minMilliseconds != null && closest < instance._data.minMilliseconds)
        return instance._data.minMilliseconds;
      if(instance._data.maxMilliseconds != null && closest > instance._data.maxMilliseconds)
        return instance._data.maxMilliseconds - (instance._data.maxMilliseconds - instance._data.stepMillisecondsBase) % instance._data.stepMilliseconds;
      return closest;
    },

    _isDayValid: function(instance, date)
    {
      var dayMilliseconds = date.getTime();
      if(DateTimePickerAPI._isValidMilliseconds(instance, dayMilliseconds))
        return true;
      var midDayMilliseconds = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0).getTime();
      var closestMilliseconds = DateTimePickerAPI._getClosestValidMilliseconds(instance, midDayMilliseconds);
      return closestMilliseconds > dayMilliseconds && closestMilliseconds < dayMilliseconds + DateTimePickerAPI._constants.MS_PER_DAY - DateTimePickerAPI._constants.MS_PER_SECOND;
    },

    _getFieldValueRaw: function(instance)
    {
      return DateTimePickerAPI._parseValue(instance, instance._data.input.val());
    },

    _getFieldValue: function(instance)
    {
      var value = DateTimePickerAPI._getFieldValueRaw(instance);
      if(value == null)
      {
        if(instance._data.stepMilliseconds % DateTimePickerAPI._constants.MS_PER_SECOND !== 0)
          value = new Date(DateTimePickerAPI._constants.REFERENCE_DATE);
        else
        {
          var dateHelper = new Date().getTime();
          value = new Date(dateHelper - (dateHelper % instance._data.stepMilliseconds));
        }
      }

      return DateTimePickerAPI._clampValue(instance, value);
    },

    _parseValue: function(instance, str)
    {
      var type = instance._data.type;

      if(type === 'datetime')
      {
        var date = new Date(str);
        if(!isNaN(date.getTime()))
          return date;
      }
      else if(type === 'date')
      {
        var parts = str.split('-');
        if(parts.length >= 3)
        {
          var year = parseInt(parts[0], 10);
          var month = parseInt(parts[1], 10) - 1;
          var day = parseInt(parts[2], 10);
          return new Date(year, month, day, 0, 0, 0, 0);
        }
      }
      else if(type === 'time')
      {
        var parts = str.split(':');
        if(parts.length >= 2)
        {
          var hour = parseInt(parts[0], 10) || 0;
          var minute = parseInt(parts[1], 10) || 0;
          var second = parts.length >= 3 ? (parseInt(parts[2], 10) || 0) : 0;
          var REFERENCE_DATE = DateTimePickerAPI._constants.REFERENCE_DATE;
          return new Date(REFERENCE_DATE.getFullYear(), REFERENCE_DATE.getMonth(), REFERENCE_DATE.getDate(), Math.max(0, Math.min(23, hour)), Math.max(0, Math.min(59, minute)), Math.max(0, Math.min(59, second)), 0);
        }
      }

      return null;
    },

    _valueToString: function(instance, value)
    {
      if(!value) return null;

      var type = instance._data.type;
      var needsSeconds = instance._data.needsSeconds;

      if(type === 'datetime')
      {
        return `${DateTimePickerAPI._formatTwoDigits(value.getFullYear())}-${DateTimePickerAPI._formatTwoDigits(value.getMonth() + 1)}-${DateTimePickerAPI._formatTwoDigits(value.getDate())}T${DateTimePickerAPI._formatTwoDigits(value.getHours())}:${DateTimePickerAPI._formatTwoDigits(value.getMinutes())}:${DateTimePickerAPI._formatTwoDigits(value.getSeconds())}`;
      }
      else if(type === 'date')
      {
        return `${DateTimePickerAPI._formatTwoDigits(value.getFullYear())}-${DateTimePickerAPI._formatTwoDigits(value.getMonth() + 1)}-${DateTimePickerAPI._formatTwoDigits(value.getDate())}`;
      }
      else if(type === 'time')
      {
        return needsSeconds ? `${DateTimePickerAPI._formatTwoDigits(value.getHours())}:${DateTimePickerAPI._formatTwoDigits(value.getMinutes())}:${DateTimePickerAPI._formatTwoDigits(value.getSeconds())}` : `${DateTimePickerAPI._formatTwoDigits(value.getHours())}:${DateTimePickerAPI._formatTwoDigits(value.getMinutes())}`;
      }

      return null;
    },

    _clampValue: function(instance, value)
    {
      if(instance._data.minMilliseconds != null)
        value = new Date(Math.max(instance._data.minMilliseconds, value.getTime()));
      if(instance._data.maxMilliseconds != null)
        value = new Date(Math.min(instance._data.maxMilliseconds, value.getTime()));
      return value;
    },

    _updateActionButton: function(instance)
    {
      instance._element.removeClass('clear arrow action-button');

      if(instance._data.input.val() && instance._data.input.val().trim().length > 0 && instance._element.hasClass('clearable'))
      {
        instance._element.addClass('action-button clear');
      }
      else
      {
        instance._element.addClass('action-button arrow');
        if(instance._element.hasClass('active'))
        {
          instance._element.addClass('rotated');
        }
        else
        {
          instance._element.removeClass('rotated');
        }
      }
    },

    _init: function(instance, options)
    {
      options = options ||
      {};

      instance._settings = {
        type: instance._data.type,
        step: options.step !== undefined ? options.step : (instance._settings.step !== undefined ? instance._settings.step : defaults.datetimepicker.step),
        min: options.min !== undefined ? options.min : (instance._settings.min !== undefined ? instance._settings.min : defaults.datetimepicker.min),
        max: options.max !== undefined ? options.max : (instance._settings.max !== undefined ? instance._settings.max : defaults.datetimepicker.max),
        clearable: options.clearable !== undefined ? options.clearable : (instance._settings.clearable !== undefined ? instance._settings.clearable : defaults.datetimepicker.clearable || instance._element.hasClass('clearable')),
        onCheckDayIsValid: options.onCheckDayIsValid !== undefined ? options.onCheckDayIsValid : instance._settings.onCheckDayIsValid,
        onDateSelect: options.onDateSelect !== undefined ? options.onDateSelect : instance._settings.onDateSelect,
        onTimeSelect: options.onTimeSelect !== undefined ? options.onTimeSelect : instance._settings.onTimeSelect,
        onOpen: options.onOpen !== undefined ? options.onOpen : instance._settings.onOpen,
        onClose: options.onClose !== undefined ? options.onClose : instance._settings.onClose,
        onBeforeValidate: options.onBeforeValidate !== undefined ? options.onBeforeValidate : instance._settings.onBeforeValidate,
        onChange: options.onChange !== undefined ? options.onChange : instance._settings.onChange
      };

      // Update rules if step/min/max changed
      DateTimePickerAPI._updateRules(instance);
      DateTimePickerAPI._updateActionButton(instance);

      // Setup event handlers if not already set up
      DateTimePickerAPI._setupEventHandlers(instance);
    },

    _setupEventHandlers: function(instance)
    {
      var element = instance._element;
      var input = instance._data.input;
      var type = instance._data.type;
      var typeClassName = type === 'datetime' ? 'datetimepicker' : (type === 'date' ? 'datepicker' : 'timepicker');

      input.off('change.ui.' + typeClassName + ' input.ui.' + typeClassName + ' blur.ui.' + typeClassName);
      element.off('mousedown.ui.' + typeClassName + ' mouseup.ui.' + typeClassName + ' mouseleave.ui.' + typeClassName);

      // Input change/input handlers
      input.on('change.ui.' + typeClassName + ' input.ui.' + typeClassName, function()
      {
        DateTimePickerAPI._setValueSafe(instance, DateTimePickerAPI._getFieldValueRaw(instance), true);
      });

      // Element click handlers
      element.on('mousedown.ui.' + typeClassName, function(e)
      {
        if(Utils.isActionButtonClick(element, e) && element.hasClass('clear'))
        {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if(!element.hasClass('active'))
        {
          DateTimePickerAPI._openPicker(instance);
        }
      });

      // Action button handlers
      element.on('mousedown.ui.' + typeClassName, function(e)
      {
        if(Utils.isActionButtonClick(element, e))
        {
          e.preventDefault();
          e.stopPropagation();
          element.addClass('pressing');
          instance._data.isPressingActionButton = true;
        }
      });

      element.on('mouseup.ui.' + typeClassName, function(e)
      {
        if(instance._data.isPressingActionButton)
        {
          e.preventDefault();
          e.stopPropagation();
          element.removeClass('pressing');
          instance._data.isPressingActionButton = false;

          if(element.hasClass('clear'))
          {
            Utils.setValueIfDifferent(input, '');
            DateTimePickerAPI._updateActionButton(instance);
          }
        }
      });

      element.on('mouseleave.ui.' + typeClassName, function(e)
      {
        if(instance._data.isPressingActionButton)
        {
          element.removeClass('pressing');
          instance._data.isPressingActionButton = false;
        }
      });
    },

    _setValueSafe: function(instance, x, ignoreTrigger)
    {
      ignoreTrigger = ignoreTrigger || false;

      if(typeof x === 'string')
        x = DateTimePickerAPI._parseValue(instance, x);

      if(!x || !(x instanceof Date))
      {
        if(!ignoreTrigger)
        {
          if(Utils.setValueIfDifferent(instance._data.input, ''))
          {
            Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
          }
        }
        else
          instance._data.input.val('');
        DateTimePickerAPI._updateActionButton(instance);
        return;
      }

      // Call onBeforeValidate callback if provided
      var validationResult = Utils.callEvent(instance._element, 'beforevalidate', instance._settings.onBeforeValidate, instance, x);
      if(validationResult === false)
      {
        return; // Validation failed, don't set value
      }
      // If validation returns a Date, use that instead
      if(validationResult instanceof Date)
      {
        x = validationResult;
      }

      instance._data.value = x;
      var element = instance._element;
      var calendar = instance._data.calendar;
      var timeSelector = instance._data.timeSelector;

      if(element.hasClass('active'))
      {
        if(calendar && calendar.hasClass('active'))
        {
          DateTimePickerAPI._buildCalendar(instance);
        }
        else if(timeSelector && timeSelector.hasClass('active'))
        {
          DateTimePickerAPI._updateWheelsFromInput(instance);
        }
      }
      else
      {
        DateTimePickerAPI._applyValueToField(instance);
      }
    },

    _applyValueToField: function(instance)
    {
      var input = instance._data.input;
      var timeSelector = instance._data.timeSelector;
      var value = instance._data.value;

      if(!value)
      {
        if(Utils.setValueIfDifferent(input, ''))
        {
          Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
        }
        return;
      }

      if(timeSelector && timeSelector.hasClass('active'))
        DateTimePickerAPI._updateWheelsItemsVisibility(instance);

      instance._data.selected = DateTimePickerAPI._clampValue(instance, value);
      var str = DateTimePickerAPI._valueToString(instance, instance._data.selected);
      if(str == input.val())
        return;

      if(Utils.setValueIfDifferent(input, str))
      {
        Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, instance.get());
      }
    },

    _isActionButtonClick: function(element, e)
    {
      return Utils.isActionButtonClick(element, e);
    },

    _openPicker: function(instance)
    {
      var element = instance._element;
      var calendar = instance._data.calendar;
      var timeSelector = instance._data.timeSelector;

      instance._data.selected = DateTimePickerAPI._getFieldValueRaw(instance);
      instance._data.value = DateTimePickerAPI._getFieldValue(instance);

      element.addClass('active');
      if(calendar)
      {
        element.data('calendar-view-mode', 'month');
        calendar.addClass('active');
        DateTimePickerAPI._buildCalendar(instance);
      }
      else if(timeSelector)
      {
        timeSelector.addClass('active');
        DateTimePickerAPI._buildTimeSelector(instance);
      }
      DateTimePickerAPI._updateActionButton(instance);

      // Trigger onOpen callback
      Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
    },

    _closePicker: function(instance)
    {
      var element = instance._element;
      var calendar = instance._data.calendar;
      var timeSelector = instance._data.timeSelector;

      element.removeClass('active');
      if(calendar)
      {
        calendar.removeClass('active');
      }
      if(timeSelector)
      {
        timeSelector.removeClass('active');
      }

      DateTimePickerAPI._updateActionButton(instance);

      var fieldValue = DateTimePickerAPI._getFieldValueRaw(instance);
      if(fieldValue)
      {
        instance._data.value = new Date(DateTimePickerAPI._getClosestValidMilliseconds(instance, fieldValue.getTime()));
        DateTimePickerAPI._applyValueToField(instance);
      }

      // Trigger onClose callback
      Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);
    },

    _buildCalendar: function(instance)
    {
      var value = instance._data.value;
      var selected = instance._data.selected;
      var minMilliseconds = instance._data.minMilliseconds;
      var maxMilliseconds = instance._data.maxMilliseconds;
      var type = instance._data.type;
      var typeClassName = type === 'datetime' ? 'datetimepicker' : (type === 'date' ? 'datepicker' : 'timepicker');

      if(!instance._data.calendar || !instance._data.calendar.length) return;

      var viewMode = instance._element.data('calendar-view-mode') || 'month';
      instance._data.calendar.empty();

      // Header
      var header = $('<div>',
      {
        class: 'calendar-header'
      });
      var nav = $('<div>',
      {
        class: 'calendar-nav'
      });

      if(viewMode === 'month')
      {
        var prevBtn = $('<button>',
        {
          html: '<i class="fas fa-chevron-left"></i>'
        });
        var nextBtn = $('<button>',
        {
          html: '<i class="fas fa-chevron-right"></i>'
        });
        var title = $('<div>',
        {
          class: 'calendar-title',
          text: labels.months[value.getMonth()] + ' ' + value.getFullYear()
        });

        if(minMilliseconds && new Date(value.getFullYear(), value.getMonth(), 1).getTime() <= minMilliseconds)
          prevBtn.prop('disabled', true);

        if(maxMilliseconds && new Date(value.getFullYear(), value.getMonth() + 1, 0).getTime() >= maxMilliseconds)
          nextBtn.prop('disabled', true);

        prevBtn.on('click.ui.' + typeClassName, function(e)
        {
          e.preventDefault();
          e.stopPropagation();
          if($(this).prop('disabled'))
            return;

          instance._data.value.setMonth(instance._data.value.getMonth() - 1);
          instance._data.value = DateTimePickerAPI._clampValue(instance, instance._data.value);
          DateTimePickerAPI._buildCalendar(instance);
        });

        nextBtn.on('click.ui.' + typeClassName, function(e)
        {
          e.preventDefault();
          e.stopPropagation();
          if($(this).prop('disabled'))
            return;

          instance._data.value.setMonth(instance._data.value.getMonth() + 1);
          instance._data.value = DateTimePickerAPI._clampValue(instance, instance._data.value);
          DateTimePickerAPI._buildCalendar(instance);
        });

        title.on('click.ui.' + typeClassName, function(e)
        {
          e.preventDefault();
          e.stopPropagation();
          instance._element.data('calendar-view-mode', 'year');
          DateTimePickerAPI._buildCalendar(instance);
        });

        nav.append(prevBtn, title, nextBtn);
      }
      else if(viewMode === 'year')
      {
        var prevBtn = $('<button>',
        {
          html: '<i class="fas fa-chevron-left"></i>'
        });
        var nextBtn = $('<button>',
        {
          html: '<i class="fas fa-chevron-right"></i>'
        });
        var title = $('<div>',
        {
          class: 'calendar-title',
          text: value.getFullYear()
        });

        var startYear = Math.floor(value.getFullYear() / 12) * 12;
        var endYear = startYear + 11;

        if(minMilliseconds != null && new Date(startYear, 11, 31, 23, 59, 59, 999).getTime() <= minMilliseconds)
          prevBtn.prop('disabled', true);

        if(maxMilliseconds != null && new Date(endYear, 0, 1, 0, 0, 0, 0).getTime() >= maxMilliseconds)
          nextBtn.prop('disabled', true);

        prevBtn.on('click.ui.' + typeClassName, function(e)
        {
          e.preventDefault();
          e.stopPropagation();
          if($(this).prop('disabled')) return;

          instance._data.value.setFullYear(instance._data.value.getFullYear() - 12);
          instance._data.value = DateTimePickerAPI._clampValue(instance, instance._data.value);
          DateTimePickerAPI._buildCalendar(instance);
        });

        nextBtn.on('click.' + typeClassName, function(e)
        {
          e.preventDefault();
          e.stopPropagation();
          if($(this).prop('disabled')) return;

          instance._data.value.setFullYear(instance._data.value.getFullYear() + 12);
          instance._data.value = DateTimePickerAPI._clampValue(instance, instance._data.value);
          DateTimePickerAPI._buildCalendar(instance);
        });

        title.on('click.' + typeClassName, function(e)
        {
          e.preventDefault();
          e.stopPropagation();
          instance._element.data('calendar-view-mode', 'month');
          DateTimePickerAPI._buildCalendar(instance);
        });

        nav.append(prevBtn, title, nextBtn);
      }

      header.append(nav);
      instance._data.calendar.append(header);

      if(viewMode === 'year')
      {
        var yearGrid = $('<div>',
        {
          class: 'calendar-year-grid'
        });
        var startYear = Math.floor(value.getFullYear() / 12) * 12;

        var minDate = minMilliseconds != null ? new Date(minMilliseconds) : null;
        var maxDate = maxMilliseconds != null ? new Date(maxMilliseconds) : null;

        var instance = instance;
        for(var y = startYear; y < startYear + 12; y++)
        {
          var yearItem = $('<div>',
          {
            class: 'calendar-year',
            text: y
          });

          var hasValidDates = true;
          if(minDate && y < minDate.getFullYear())
          {
            hasValidDates = false;
          }
          if(maxDate && y > maxDate.getFullYear())
          {
            hasValidDates = false;
          }

          if(!hasValidDates)
          {
            yearItem.addClass('disabled');
          }
          else
          {
            if(y === value.getFullYear())
            {
              yearItem.addClass('selected');
            }
            yearItem.on('click.' + typeClassName, function(e)
            {
              e.preventDefault();
              e.stopPropagation();
              instance._data.value.setFullYear(parseInt($(this).text(), 10));
              instance._data.value = DateTimePickerAPI._clampValue(instance, instance._data.value);
              instance._element.data('calendar-view-mode', 'month');
              DateTimePickerAPI._buildCalendar(instance);
            });
          }

          yearGrid.append(yearItem);
        }
        instance._data.calendar.append(yearGrid);
      }
      else if(viewMode === 'month')
      {
        var grid = $('<div>',
        {
          class: 'calendar-grid'
        });
        var dayNames = labels.days;
        dayNames.forEach(function(day)
        {
          grid.append($('<div>',
          {
            class: 'calendar-day-header',
            text: day
          }));
        });

        var firstDay = new Date(value.getFullYear(), value.getMonth(), 1).getDay();
        var daysInMonth = new Date(value.getFullYear(), value.getMonth() + 1, 0).getDate();
        var today = new Date();
        var prevMonthDays = new Date(value.getFullYear(), value.getMonth(), 0).getDate();

        for(var i = firstDay - 1; i >= 0; i--)
        {
          var day = prevMonthDays - i;
          var dayEl = $('<div>',
          {
            class: 'calendar-day other-month disabled',
            text: day
          });
          grid.append(dayEl);
        }

        for(var d = 1; d <= daysInMonth; d++)
        {
          var date = new Date(value.getFullYear(), value.getMonth(), d, 0, 0, 0, 0);
          var isValid = DateTimePickerAPI._isDayValid(instance, date);
          var dayEl = $('<div>',
          {
            class: 'calendar-day',
            text: d
          });

          if(!isValid)
            dayEl.addClass('disabled');
          else
          {
            var checkResult = Utils.callEvent(instance._element, 'checkdayisvalid', instance._settings.onCheckDayIsValid, instance, date);
            if(checkResult !== undefined)
            {
              isValid = checkResult;
            }
          }

          if(date.toDateString() === today.toDateString())
          {
            dayEl.addClass('today');
          }

          if(selected && date.getDate() === selected.getDate() && date.getMonth() === selected.getMonth() && date.getFullYear() === selected.getFullYear())
          {
            dayEl.addClass('selected');
          }

          if(isValid)
          {
            dayEl.on('click.ui.' + typeClassName, function(e)
            {
              e.preventDefault();
              e.stopPropagation();
              var dayNum = parseInt($(this).text(), 10);

              instance._data.value.setDate(dayNum);

              // Trigger onDateSelect callback
              Utils.callEvent(instance._element, 'dateselect', instance._settings.onDateSelect, instance, new Date(instance._data.value));

              DateTimePickerAPI._applyValueToField(instance);

              if(instance._data.timeSelector)
              {
                instance._data.calendar.removeClass('active');
                instance._data.timeSelector.addClass('active');
                DateTimePickerAPI._buildTimeSelector(instance);
              }
              else
              {
                DateTimePickerAPI._closePicker(instance);
              }
            });
          }

          grid.append(dayEl);
        }

        var totalCells = grid.children().length;
        var remaining = (totalCells > 42) ? 49 - totalCells : 42 - totalCells;
        for(var n = 1; n <= remaining; n++)
        {
          var dayEl = $('<div>',
          {
            class: 'calendar-day other-month disabled',
            text: n
          });
          grid.append(dayEl);
        }

        instance._data.calendar.append(grid);
      }
    },

    _scrollWheelToValue: function(instance, wheel, targetValue, snap, setting)
    {
      setting = setting || false;
      var wheelInner = wheel.find('.time-wheel-inner');
      var value = instance._data.value;

      var realItems = wheelInner.find('.time-wheel-item').not('.invalid');
      if(realItems.length === 0)
        return;

      var found = realItems.filter(function()
      {
        return $(this).data('index') == targetValue;
      });

      if(!found.length)
        return;

      var index = realItems.index(found);
      var itemHeight = realItems.first().outerHeight(true) || 40;
      var targetScroll = index * itemHeight;

      wheelInner.find('.time-wheel-item').removeClass('selected');
      found.addClass('selected');

      if(setting)
      {
        var index = found.data('index');
        if(wheel.hasClass('time-wheel-hour') && index != value.getHours())
        {
          value.setHours(index);

          // Trigger onTimeSelect callback for time/datetime types
          if(instance._data.type === 'time' || instance._data.type === 'datetime')
          {
            var timeObj = {
              hour: value.getHours(),
              minute: value.getMinutes(),
              second: value.getSeconds()
            };
            Utils.callEvent(instance._element, 'timeselect', instance._settings.onTimeSelect, instance, timeObj);
          }

          DateTimePickerAPI._applyValueToField(instance);
        }
        else if(wheel.hasClass('time-wheel-minute') && index != value.getMinutes())
        {
          value.setMinutes(index);

          // Trigger onTimeSelect callback for time/datetime types
          if(instance._data.type === 'time' || instance._data.type === 'datetime')
          {
            var timeObj = {
              hour: value.getHours(),
              minute: value.getMinutes(),
              second: value.getSeconds()
            };
            Utils.callEvent(instance._element, 'timeselect', instance._settings.onTimeSelect, instance, timeObj);
          }

          DateTimePickerAPI._applyValueToField(instance);
        }
        else if(wheel.hasClass('time-wheel-second') && index != value.getSeconds())
        {
          value.setSeconds(index);

          // Trigger onTimeSelect callback for time/datetime types
          if(instance._data.type === 'time' || instance._data.type === 'datetime')
          {
            var timeObj = {
              hour: value.getHours(),
              minute: value.getMinutes(),
              second: value.getSeconds()
            };
            Utils.callEvent(instance._element, 'timeselect', instance._settings.onTimeSelect, instance, timeObj);
          }

          DateTimePickerAPI._applyValueToField(instance);
        }
      }

      if(snap)
      {
        wheelInner.css('scroll-behavior', 'auto');
        wheelInner[0].scrollTop = targetScroll;
        setTimeout(function()
        {
          wheelInner.css('scroll-behavior', '');
        }, 0);
      }
      else
      {
        wheelInner.data('animating', true);

        wheelInner[0].scrollTop = targetScroll;
        setTimeout(function()
        {
          wheelInner.data('animating', false);
        }, 300);
      }
    },

    _createWheel: function(instance, maxValue, className)
    {
      var wheel = $('<div>',
      {
        class: 'time-wheel ' + className
      });
      var wheelInner = $('<div>',
      {
        class: 'time-wheel-inner'
      });

      // Initialize drag state in instance if not exists
      if(!instance._data.dragState)
      {
        instance._data.dragState = {};
      }
      var dragState = instance._data.dragState;

      // Initialize wheel-specific drag state
      if(!dragState[className])
      {
        dragState[className] = {
          isDragging: false,
          dragStartY: 0,
          dragStartScroll: 0,
          dragVelocity: 0,
          lastDragY: 0,
          lastDragTime: 0,
          dragAnimationFrame: null
        };
      }
      var wheelDragState = dragState[className];

      for(var i = 0; i <= maxValue; i++)
      {
        var item = $('<div>',
        {
          class: 'time-wheel-item',
          'data-index': i,
          text: DateTimePickerAPI._formatTwoDigits(i)
        });

        item.on('click', function(e)
        {
          e.stopPropagation();

          var selectedItem = $(this);
          var wheelEl = wheelInner.closest('.time-wheel');
          if(wheelInner.data('animating')) return;
          if(wheelInner.data('hasDragged')) return;

          DateTimePickerAPI._scrollWheelToValue(instance, wheelEl, selectedItem.data('index'), false, true);
          DateTimePickerAPI._closePicker(instance);
        });

        wheelInner.append(item);
      }

      wheel.append(wheelInner);

      function getScrollBounds()
      {
        var maxScroll = wheelInner[0].scrollHeight - wheelInner[0].clientHeight;
        return {
          min: 0,
          max: Math.max(0, maxScroll)
        };
      }

      function snapToItem()
      {
        if(wheelInner.data('animating')) return;

        var realItems = wheelInner.find('.time-wheel-item').not('.invalid');
        if(realItems.length === 0) return;

        var itemHeight = realItems.first().outerHeight(true) || 40;
        var current = wheelInner.scrollTop();
        var closestIndex = Math.round(current / itemHeight);

        DateTimePickerAPI._scrollWheelToValue(instance, wheel, realItems.eq(closestIndex).data('index'), false, true);
      }
      
      wheelInner.on('mousedown', function(e)
      {
        if(wheelDragState.dragAnimationFrame)
        {
          cancelAnimationFrame(wheelDragState.dragAnimationFrame);
          wheelDragState.dragAnimationFrame = null;
        }

        wheelDragState.isDragging = true;
        wheelInner.data('hasDragged', false);
        wheelDragState.dragStartY = e.clientY;
        wheelDragState.dragStartScroll = wheelInner.scrollTop();
        wheelDragState.lastDragY = e.clientY;
        wheelDragState.lastDragTime = Date.now();
        wheelDragState.dragVelocity = 0;

        wheelInner.css('cursor', 'grabbing');
        wheelInner.css('user-select', 'none');

        e.preventDefault();
      });

      // Store wheel reference in dragState so we can identify which wheel is dragging
      wheelDragState.wheelInner = wheelInner;

      var scrollTimeout = null;
      wheelInner.on('scroll.wheelupdate', function()
      {
        if(wheelDragState.isDragging) return;
        if(wheel.data('animating')) return;

        clearTimeout(scrollTimeout);

        scrollTimeout = setTimeout(function()
        {
          scrollTimeout = null;
          if(!wheel.data('animating'))
          {
            snapToItem();
          }
        }, 100);
      });

      return wheel;
    },

    _buildTimeSelector: function(instance)
    {
      var timeSelector = instance._data.timeSelector;
      var needsHours = instance._data.needsHours;
      var needsMinutes = instance._data.needsMinutes;
      var needsSeconds = instance._data.needsSeconds;
      var value = instance._data.value;

      if(!timeSelector || !timeSelector.length) return;
      var wheelContainer = $('<div>',
      {
        class: 'time-wheel-container'
      });
      timeSelector.empty();

      if(needsHours)
      {
        instance._data.hourWheel = DateTimePickerAPI._createWheel(instance, 23, 'time-wheel-hour');
        wheelContainer.append(instance._data.hourWheel);

        setTimeout(function()
        {
          DateTimePickerAPI._scrollWheelToValue(instance, instance._data.hourWheel, value.getHours(), false);
        }, 1);
      }

      if(needsHours && (needsMinutes || needsSeconds))
      {
        var colon1 = $('<div>',
        {
          class: 'time-wheel-divider time-wheel-colon-1',
          text: ':'
        });
        wheelContainer.append(colon1);
      }

      if(needsMinutes)
      {
        instance._data.minuteWheel = DateTimePickerAPI._createWheel(instance, 59, 'time-wheel-minute');
        wheelContainer.append(instance._data.minuteWheel);
        setTimeout(function()
        {
          DateTimePickerAPI._scrollWheelToValue(instance, instance._data.minuteWheel, value.getMinutes(), false);
        }, 1);
      }

      if(needsMinutes && needsSeconds)
      {
        var colon2 = $('<div>',
        {
          class: 'time-wheel-divider time-wheel-colon-2',
          text: ':'
        });
        wheelContainer.append(colon2);
      }

      if(needsSeconds)
      {
        wheelContainer.addClass('has-seconds');
        instance._data.secondWheel = DateTimePickerAPI._createWheel(instance, 59, 'time-wheel-second');
        setTimeout(function()
        {
          DateTimePickerAPI._scrollWheelToValue(instance, instance._data.secondWheel, value.getSeconds(), false);
        }, 1);
        wheelContainer.append(instance._data.secondWheel);
      }

      timeSelector.append(wheelContainer);
      DateTimePickerAPI._updateWheelsItemsVisibility(instance);
    },

    _updateWheelsFromInput: function(instance)
    {
      var selected = instance._data.selected;
      var value = instance._data.value;
      var needsHours = instance._data.needsHours;
      var needsMinutes = instance._data.needsMinutes;
      var needsSeconds = instance._data.needsSeconds;
      var hourWheel = instance._data.hourWheel;
      var minuteWheel = instance._data.minuteWheel;
      var secondWheel = instance._data.secondWheel;

      if(selected)
      {
        if(needsHours && value.getHours() != selected.getHours())
        {
          selected.setHours(value.getHours());
          DateTimePickerAPI._scrollWheelToValue(instance, hourWheel, value.getHours(), true);
        }

        if(needsMinutes && value.getMinutes() != selected.getMinutes())
        {
          selected.setMinutes(value.getMinutes());
          DateTimePickerAPI._scrollWheelToValue(instance, minuteWheel, value.getMinutes(), true);
        }

        if(needsSeconds && value.getSeconds() != selected.getSeconds())
        {
          selected.setSeconds(value.getSeconds());
          DateTimePickerAPI._scrollWheelToValue(instance, secondWheel, value.getSeconds(), true);
        }
      }
      else
      {
        selected = new Date(value.getTime());
        instance._data.selected = selected;
        if(needsHours)
        {
          DateTimePickerAPI._scrollWheelToValue(instance, hourWheel, value.getHours(), true);
        }
        if(needsMinutes)
        {
          DateTimePickerAPI._scrollWheelToValue(instance, minuteWheel, value.getMinutes(), true);
        }
        if(needsSeconds)
        {
          DateTimePickerAPI._scrollWheelToValue(instance, secondWheel, value.getSeconds(), true);
        }
      }
    },

    _updateWheelsItemsVisibility: function(instance)
    {
      var value = instance._data.value;
      var selected = instance._data.selected;
      var needsHours = instance._data.needsHours;
      var needsMinutes = instance._data.needsMinutes;
      var needsSeconds = instance._data.needsSeconds;
      var hourWheel = instance._data.hourWheel;
      var minuteWheel = instance._data.minuteWheel;
      var secondWheel = instance._data.secondWheel;
      var stepMilliseconds = instance._data.stepMilliseconds;

      function updateWheelItemsVisibility(wheel, multiplier, testBase)
      {
        var items = wheel.find('.time-wheel-item');
        for(var i = 0; i < items.length; i++)
        {
          var item = $(items[i]);
          var index = item.data('index');
          var testValue = new Date(testBase.getTime() + index * multiplier).getTime();
          if(DateTimePickerAPI._isValidMilliseconds(instance, testValue))
          {
            item.removeClass('invalid');
            item.show();
          }
          else
          {
            var halfway = testValue + (multiplier / 2);
            var closestIndex = DateTimePickerAPI._getClosestValidMilliseconds(instance, halfway);
            if(closestIndex > testValue && closestIndex < testValue + multiplier)
            {
              item.removeClass('invalid');
              item.show();
            }
            else
            {
              item.addClass('invalid');
              item.hide();
            }
          }
        }

        if(wheel.find('.time-wheel-item.invalid.selected').length > 0)
          return false;

        return selected == null || wheel.find('.time-wheel-item.selected').length > 0;
      }

      if(needsHours)
      {
        if(!updateWheelItemsVisibility(hourWheel, DateTimePickerAPI._constants.MS_PER_HOUR, new Date(value.getFullYear(), value.getMonth(), value.getDate(), 0, 0, 0, 0)))
        {
          instance._data.value = new Date(DateTimePickerAPI._getClosestValidMilliseconds(instance, value.getTime()));
          DateTimePickerAPI._scrollWheelToValue(instance, hourWheel, instance._data.value.getHours(), false);
          return DateTimePickerAPI._updateWheelsItemsVisibility(instance);
        }
      }
      if(needsMinutes)
      {
        if(!updateWheelItemsVisibility(minuteWheel, DateTimePickerAPI._constants.MS_PER_MINUTE, new Date(value.getFullYear(), value.getMonth(), value.getDate(), value.getHours(), 0, 0, 0)))
        {
          instance._data.value = new Date(DateTimePickerAPI._getClosestValidMilliseconds(instance, value.getTime()));
          DateTimePickerAPI._scrollWheelToValue(instance, minuteWheel, instance._data.value.getMinutes(), false);
          return DateTimePickerAPI._updateWheelsItemsVisibility(instance);
        }
      }
      if(needsSeconds)
      {
        if(!updateWheelItemsVisibility(secondWheel, DateTimePickerAPI._constants.MS_PER_SECOND, new Date(value.getFullYear(), value.getMonth(), value.getDate(), value.getHours(), value.getMinutes(), 0, 0)))
        {
          instance._data.value = new Date(DateTimePickerAPI._getClosestValidMilliseconds(instance, value.getTime()));
          DateTimePickerAPI._scrollWheelToValue(instance, secondWheel, instance._data.value.getSeconds(), false);
          return DateTimePickerAPI._updateWheelsItemsVisibility(instance);
        }
      }
    }
  }

  $(document).on('click.datetimepicker click.datepicker click.timepicker', function(e)
  {
    $('.ui.input.datetimepicker, .ui.input.datepicker, .ui.input.timepicker').each(function()
    {
      var picker = $(this);
      var type = picker.hasClass('datetimepicker') ? 'datetimepicker' : (picker.hasClass('datepicker') ? 'datepicker' : 'timepicker');
      var pickerInstance = picker.data(type + '-api');
      if(pickerInstance && pickerInstance._element.hasClass('active'))
      {
        if(!picker.is(e.target) && picker.has(e.target).length === 0)
        {
          DateTimePickerAPI._closePicker(pickerInstance);
        }
      }
    });
  });

  $(document).on('mousemove.datetimepicker mousemove.datepicker mousemove.timepicker', function(e)
  {
    $('.ui.input.datetimepicker, .ui.input.datepicker, .ui.input.timepicker').each(function()
    {
      var picker = $(this);
      var type = picker.hasClass('datetimepicker') ? 'datetimepicker' : (picker.hasClass('datepicker') ? 'datepicker' : 'timepicker');
      var pickerInstance = picker.data(type + '-api');
      if(!pickerInstance || !pickerInstance._data.dragState) return;

      var pickerDragState = pickerInstance._data.dragState;
      for(var key in pickerDragState)
      {
        var wheelState = pickerDragState[key];
        if(wheelState.isDragging && wheelState.wheelInner)
        {
          var inner = wheelState.wheelInner;
          var deltaY = e.clientY - wheelState.dragStartY;

          if(Math.abs(deltaY) > 3)
          {
            inner.data('hasDragged', true);
          }

          var wheel = inner.closest('.time-wheel');
          var maxScroll = inner[0].scrollHeight - inner[0].clientHeight;
          var bounds = {
            min: 0,
            max: Math.max(0, maxScroll)
          };
          var clampScroll = function(scrollTop)
          {
            return Math.max(bounds.min, Math.min(bounds.max, scrollTop));
          };

          var newScroll = clampScroll(wheelState.dragStartScroll - deltaY);

          var currentTime = Date.now();
          var timeDelta = currentTime - wheelState.lastDragTime;
          if(timeDelta > 0)
          {
            wheelState.dragVelocity = (e.clientY - wheelState.lastDragY) / timeDelta;
          }
          wheelState.lastDragY = e.clientY;
          wheelState.lastDragTime = currentTime;

          if(wheelState.dragAnimationFrame)
          {
            cancelAnimationFrame(wheelState.dragAnimationFrame);
          }

          wheelState.dragAnimationFrame = requestAnimationFrame(function()
          {
            inner[0].scrollTop = newScroll;
            wheelState.dragAnimationFrame = null;
          });

          return false; // Found dragging wheel, stop checking
        }
      }
    });
  });

  $(document).on('mouseup.datetimepicker mouseup.datepicker mouseup.timepicker', function(e)
  {
    $('.ui.input.datetimepicker, .ui.input.datepicker, .ui.input.timepicker').each(function()
    {
      var picker = $(this);
      var type = picker.hasClass('datetimepicker') ? 'datetimepicker' : (picker.hasClass('datepicker') ? 'datepicker' : 'timepicker');
      var pickerInstance = picker.data(type + '-api');
      if(!pickerInstance || !pickerInstance._data.dragState) return;

      var pickerDragState = pickerInstance._data.dragState;
      for(var key in pickerDragState)
      {
        var wheelState = pickerDragState[key];
        if(wheelState.isDragging && wheelState.wheelInner)
        {
          var inner = wheelState.wheelInner;
          var wheel = inner.closest('.time-wheel');

          if(wheelState.dragAnimationFrame)
          {
            cancelAnimationFrame(wheelState.dragAnimationFrame);
            wheelState.dragAnimationFrame = null;
          }

          wheelState.isDragging = false;
          inner.css('cursor', '');
          inner.css('user-select', '');

          var maxScroll = inner[0].scrollHeight - inner[0].clientHeight;
          var bounds = {
            min: 0,
            max: Math.max(0, maxScroll)
          };
          var clampScroll = function(scrollTop)
          {
            return Math.max(bounds.min, Math.min(bounds.max, scrollTop));
          };

          var snapToItem = function()
          {
            if(inner.data('animating')) return;
            var realItems = inner.find('.time-wheel-item').not('.invalid');
            if(realItems.length === 0) return;
            var itemHeight = realItems.first().outerHeight(true) || 40;
            var current = inner.scrollTop();
            var closestIndex = Math.round(current / itemHeight);
            DateTimePickerAPI._scrollWheelToValue(pickerInstance, wheel, realItems.eq(closestIndex).data('index'), false, true);
          };

          if(Math.abs(wheelState.dragVelocity) > 0.5)
          {
            var momentum = wheelState.dragVelocity * 200;
            var currentScroll = inner.scrollTop();
            var targetScroll = clampScroll(currentScroll - momentum);

            var startScroll = currentScroll;
            var distance = targetScroll - startScroll;
            var duration = Math.min(500, Math.abs(distance) * 1.5);
            var startTime = null;

            function easeOutCubic(t)
            {
              return 1 - Math.pow(1 - t, 3);
            }

            function animateMomentum(currentTime)
            {
              if(startTime === null) startTime = currentTime;
              var elapsed = currentTime - startTime;
              var progress = Math.min(elapsed / duration, 1);

              var eased = easeOutCubic(progress);
              var currentScrollPos = clampScroll(startScroll + (distance * eased));
              inner[0].scrollTop = currentScrollPos;

              if(progress < 1)
              {
                requestAnimationFrame(animateMomentum);
              }
              else
              {
                setTimeout(function()
                {
                  snapToItem();
                }, 50);
              }
            }

            requestAnimationFrame(animateMomentum);
          }
          else
          {
            setTimeout(function()
            {
              snapToItem();
            }, 50);
          }

          return false; // Found dragging wheel, stop checking
        }
      }
    });
  });

  $.fn.datetimepicker = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('datetimepicker-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return DateTimePickerAPI.setup(elm, 'datetime', options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      val: function(value)
      {
        if(arguments.length === 0)
        {
          // Getter - return first item's value
          return api[0].val();
        }
        else
        {
          // Setter - set value on all items
          for (var i = 0; i < api.length; i++)
          {
            var item = api[i];
            item.val(value);
          }
          return this;
        }
      },
      get: function()
      {
        return api[0].get();
      },
      set: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.set(value);
        }
        return this;
      },
      clear: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.clear();
        }
        return this;
      },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      onCheckDayIsValid: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onCheckDayIsValid(callback);
        }
        return this;
      },
      onDateSelect: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onDateSelect(callback);
        }
        return this;
      },
      onTimeSelect: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onTimeSelect(callback);
        }
        return this;
      },
      onOpen: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onOpen(callback);
        }
        return this;
      },
      onClose: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onClose(callback);
        }
        return this;
      },
      onBeforeValidate: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onBeforeValidate(callback);
        }
        return this;
      },
      onChange: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onChange(callback);
        }
        return this;
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  // Add destroy to DateTimePickerAPI
  DateTimePickerAPI.destroy = function(instance)
  {
    instance._element.off('.datepicker .timepicker .datetimepicker');
    var apiKey = instance._data.type + 'picker-api';
    instance._element.removeData(apiKey);
    return instance;
  };

  $.fn.datepicker = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('datepicker-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return DateTimePickerAPI.setup(elm, 'date', options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      val: function(value)
      {
        if(arguments.length === 0)
        {
          return api[0].val();
        }
        else
        {
          // Setter - set value on all items
          for (var i = 0; i < api.length; i++)
          {
            var item = api[i];
            item.val(value);
          }
          return this;
        }
      },
      get: function()
      {
        return api[0].get();
      },
      set: function(value)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.set(value);
        }
        return this;
      },
      clear: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.clear();
        }
        return this;
      },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      onCheckDayIsValid: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onCheckDayIsValid(callback);
        }
        return this;
      },
      onDateSelect: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onDateSelect(callback);
        }
        return this;
      },
      onTimeSelect: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onTimeSelect(callback);
        }
        return this;
      },
      onOpen: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onOpen(callback);
        }
        return this;
      },
      onClose: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onClose(callback);
        }
        return this;
      },
      onBeforeValidate: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onBeforeValidate(callback);
        }
        return this;
      },
      onChange: function(callback)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.onChange(callback);
        }
        return this;
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  $.fn.timepicker = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('timepicker-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return DateTimePickerAPI.setup(elm, 'time', options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  /* ==========================================================================
      MODAL API
      ========================================================================== */

  var openModalsStack = [];

  var ModalAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      // Check if API already exists
      if(!Utils.isEmpty(element) && element.data('modal-api'))
      {
        var instance = element.data('modal-api');
        if(Utils.isObject(options))
          ModalAPI._init(instance, options);
        return instance;
      }

      // Auto-detect if element is already a modal card and use it as content
      if(!Utils.isEmpty(element) && element.hasClass('ui') && element.hasClass('modal') && element.hasClass('card'))
      {
        if(!options) options = {};
        if(options.content === undefined)
        {
          options.content = element;
        }
      }

      var instance = {
        _settings:
        {},
        _data:
        {
          dialog: null,
          backdrop: null,
          useCustomDialog: false
        },
        _events:
        {},
        _element: element,
        elm: function()
        {
          return instance._data.backdrop ? instance._data.backdrop.backdrop[0] : (instance._data.dialog ? instance._data.dialog[0] : null);
        },
        open: function()
        {
          return ModalAPI.open(instance);
        },
        close: function()
        {
          return ModalAPI.close(instance);
        },
        isOpen: function()
        {
          return ModalAPI.isOpen(instance);
        },
        destroy: function()
        {
          return ModalAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          ModalAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));
          return instance;
        }
      };

      // Store API on element if provided
      if(!Utils.isEmpty(instance._element))
      {
        instance._element.data('modal-api', instance);
      }

      ModalAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options || {};
      
      // Merge with defaults and existing settings
      var mergedOptions = $.extend({}, defaults.modal, instance._settings || {}, options);

      instance._settings = {
        title: mergedOptions.title !== undefined ? mergedOptions.title : defaults.modal.title,
        message: mergedOptions.message !== undefined ? mergedOptions.message : defaults.modal.message,
        color: mergedOptions.color !== undefined ? mergedOptions.color : defaults.modal.color,
        icon: mergedOptions.icon !== undefined ? mergedOptions.icon : defaults.modal.icon,
        inverted: mergedOptions.inverted !== undefined ? mergedOptions.inverted : defaults.modal.inverted,
        size: mergedOptions.size !== undefined ? mergedOptions.size : defaults.modal.size,
        closable: mergedOptions.closable !== undefined ? mergedOptions.closable : defaults.modal.closable,
        closeOnBackdrop: mergedOptions.closeOnBackdrop !== undefined ? mergedOptions.closeOnBackdrop : defaults.modal.closeOnBackdrop,
        closeOnEscape: mergedOptions.closeOnEscape !== undefined ? mergedOptions.closeOnEscape : defaults.modal.closeOnEscape,
        backdrop: mergedOptions.backdrop !== undefined ? mergedOptions.backdrop : defaults.modal.backdrop,
        content: mergedOptions.content !== undefined ? mergedOptions.content : defaults.modal.content,
        actions: mergedOptions.actions !== undefined ? mergedOptions.actions : defaults.modal.actions,
        onOpen: mergedOptions.onOpen !== undefined ? mergedOptions.onOpen : instance._settings.onOpen,
        onClose: mergedOptions.onClose !== undefined ? mergedOptions.onClose : instance._settings.onClose,
        onPerformAction: mergedOptions.onPerformAction !== undefined ? mergedOptions.onPerformAction : instance._settings.onPerformAction
      };
      
      return instance;
    },

    _buildDialog: function(instance)
    {
      if(instance._data.dialog && !instance._data.useCustomDialog && instance._data.dialog.parent().length > 0)
      {
        instance._data.dialog.remove();
      }

      // If content itself is a pre-built modal card, use it directly
      if(instance._settings.content && (instance._settings.content.jquery || instance._settings.content.nodeType === 1))
      {
        var raw = instance._settings.content.jquery ? instance._settings.content : $(instance._settings.content);
        if(raw.hasClass('ui') && raw.hasClass('modal') && raw.hasClass('card'))
        {
          instance._data.dialog = raw;
          instance._data.useCustomDialog = true;
          // Detach if already in DOM to avoid duplicate elements
          if(instance._data.dialog.parent().length > 0)
          {
            instance._data.dialog.detach();
          }
          return instance._data.dialog;
        }
      }

      // Build new dialog
      instance._data.useCustomDialog = false;
      var colorClass = instance._settings.color || '';
      var baseClasses = 'ui modal card ' + colorClass;
      if(instance._settings.inverted)
      {
        baseClasses += ' inverted';
      }

      if(instance._settings.size === 'small')
      {
        baseClasses += ' small';
      }
      else if(instance._settings.size === 'large')
      {
        baseClasses += ' large';
      }
      else if(instance._settings.size === 'full')
      {
        baseClasses += ' full';
      }

      instance._data.dialog = $('<div>',
      {
        class: baseClasses
      });

      // Header
      if(instance._settings.title || instance._settings.icon)
      {
        var header = $('<div>',
        {
          class: 'header'
        });

        if(instance._settings.icon)
        {
          $('<i>',
          {
            class: instance._settings.icon
          }).appendTo(header);
        }

        if(instance._settings.title)
        {
          $('<h3>',
          {
            text: instance._settings.title
          }).appendTo(header);
        }

        instance._data.dialog.append(header);
      }

      // Body
      var body = $('<div>',
      {
        class: 'body'
      });

      if(instance._settings.content)
      {
        var content;
        if(instance._settings.content.jquery)
        {
          content = instance._settings.content;
        }
        else if(instance._settings.content.nodeType === 1)
        {
          content = $(instance._settings.content);
        }
        else if(typeof instance._settings.content === 'string')
        {
          content = $('<div>').html(instance._settings.content);
        }
        if(content)
        {
          body.append(content);
        }
      }
      else if(instance._settings.message)
      {
        $('<p>',
        {
          text: instance._settings.message
        }).appendTo(body);
      }

      instance._data.dialog.append(body);

      // Footer / actions
      if(Array.isArray(instance._settings.actions) && instance._settings.actions.length > 0)
      {
        var footer = $('<div>',
        {
          class: 'footer'
        });

        instance._settings.actions.forEach(function(action)
        {
          var btnClasses = 'ui button';
          if(action.variant === 'outline')
          {
            btnClasses += ' outline';
          }
          if(action.color)
          {
            btnClasses += ' ' + action.color;
          }

          var btn = $('<button>',
          {
            type: 'button',
            class: btnClasses,
            text: action.text || ''
          });

          var actionType = action.type;
          if(actionType)
          {
            btn.attr('data-action-type', actionType);
          }

          if(typeof action.onClick === 'function')
          {
            btn.data('action-onclick', action.onClick);
          }

          footer.append(btn);
        });

        instance._data.dialog.append(footer);
      }

      // Store API on dialog
      instance._data.dialog.data('modal-api', instance);

      return instance._data.dialog;
    },

    _setupActionHandlers: function(instance)
    {
      if(!instance._data.dialog) return;

      // Remove existing handlers
      instance._data.dialog.off('click.modal-action', '.footer > button[data-action-type]');

      // Add click handler for action buttons
      instance._data.dialog.on('click.modal-action', '.footer > button[data-action-type]', function(e)
      {
        e.preventDefault();
        e.stopPropagation();

        var btn = $(this);
        var actionType = btn.data('action-type');
        var onClick = btn.data('action-onclick');
        
        // Call onClick if provided
        if(onClick)
        {
          eval(onClick);
        }

        // Call onPerformAction callback (always called, regardless of action type)
        Utils.callEvent(instance._element, 'performaction', instance._settings.onPerformAction, instance, actionType, btn);

        // Auto-close for cancel and confirm actions
        if(actionType === 'cancel' || actionType === 'confirm')
        {
          ModalAPI.close(instance);
        }
      });
    },

    close: function(instance)
    {
      if(!ModalAPI.isOpen(instance)) return instance;

      var index = openModalsStack.indexOf(instance._data.backdrop);
      if(index !== -1)
      {
        openModalsStack.splice(index, 1);
      }

      if(instance._data.dialog)
      {
        // Remove active class to trigger exit transition
        instance._data.dialog.removeClass('active');
        
        setTimeout(function()
        {
          if(instance._data.dialog && !instance._data.dialog.hasClass('active'))
          {
            instance._data.dialog.css('display', 'none');

            if(instance._data.useCustomDialog)
            {
              var elm = instance._element;
              $('body').append(elm);
            }
          }
        }, 500); // Match CSS transition duration
      }
      

      // Hide backdrop (auto-removes after timeout, which will also remove dialog if not custom)
      if(instance._data.backdrop)
      {
        BackdropManager.hide(instance._data.backdrop);
        instance._data.backdrop = null;
      }
      
      // Update z-index of remaining modals in stack
      ModalAPI._updateModalZIndexes();

      // Update body scroll lock
      if(openModalsStack.length === 0)
      {
        $('body').css('overflow', '');
      }

      // Trigger onClose callback
      Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);

      return instance;
    },

    isOpen: function(instance)
    {
      return instance._data.dialog && instance._data.dialog.hasClass('active') && instance._data.backdrop && openModalsStack.indexOf(instance._data.backdrop) !== -1;
    },

    open: function(instance)
    {
      if(ModalAPI.isOpen(instance) || instance._data.backdrop) return instance;

      // Build dialog if needed
      if(!instance._data.dialog)
      {
        ModalAPI._buildDialog(instance);
      }

      ModalAPI._setupActionHandlers(instance);

      // Create/show backdrop
      var backdropId = 'modal-' + Math.random().toString(36).substr(2, 9);
      
      // Calculate z-index based on stack position (later modals have higher z-index)
      var stackIndex = openModalsStack.length;
      var modalZIndex = BackdropManager._constants.MODAL_Z_INDEX_BASE + stackIndex;
      
      var backdrop = BackdropManager.show(
      {
        id: backdropId,
        backdrop: instance._settings.backdrop || 'clear',
        zIndex: modalZIndex,
        fullscreen: true,
        closeOnClick: instance._settings.closeOnBackdrop === true,
        onClickToClose: function()
        {
          if(instance._settings.closeOnBackdrop === true)
          {
            ModalAPI.close(instance);
          }
        }
      });
      instance._data.backdrop = backdrop;
      // Store modal instance reference on backdrop for global ESC handler
      backdrop.modalInstance = instance;

      // Append dialog to backdrop
      backdrop.backdrop.append(instance._data.dialog);

      // Set display: flex first (but keep transform/opacity for transition)
      // This allows the transform transition to work
      instance._data.dialog.css('display', 'flex');
      
      // Force reflow to ensure display change is applied
      instance._data.dialog[0].offsetHeight;

      // Now add active class to trigger transform transition
      // Use requestAnimationFrame to ensure smooth transition
      if(window.requestAnimationFrame)
      {
        window.requestAnimationFrame(function()
        {
          instance._data.dialog.addClass('active');
        });
      }
      else
      {
        instance._data.dialog.addClass('active');
      }

      // Add to stack
      openModalsStack.push(backdrop);
      
      // Update z-index of all modals in stack to ensure proper stacking
      ModalAPI._updateModalZIndexes();

      // Body scroll lock
      $('body').css('overflow', 'hidden');

      // Trigger onOpen callback
      Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
    },

    _updateModalZIndexes: function()
    {
      // Update z-index of all modals in stack based on their position
      // Later modals (higher index) get higher z-index
      for(var i = 0; i < openModalsStack.length; i++)
      {
        var backdrop = openModalsStack[i];
        var modalZIndex = BackdropManager._constants.MODAL_Z_INDEX_BASE + i;
        
        if(backdrop && backdrop.backdrop)
        {
          backdrop.backdrop.css('z-index', modalZIndex);
          
          // Also update the dialog z-index if it exists
          if(backdrop.modalInstance && backdrop.modalInstance._data && backdrop.modalInstance._data.dialog)
          {
            backdrop.modalInstance._data.dialog.css('z-index', modalZIndex + 1);
          }
        }
      }
    },

    destroy: function(instance)
    {
      ModalAPI.close(instance);
      if(instance._data.dialog && !instance._data.useCustomDialog)
      {
        instance._data.dialog.remove();
      }
      if(instance._element)
      {
        instance._element.removeData('modal-api');
      }
      return instance;
    }
  };

  
  $.modal = {
    show: function(options)
    {
      var modalInstance = ModalAPI.setup(null, options);
      ModalAPI.open(modalInstance);
      return modalInstance;
    },

    create: function(options)
    {
      return ModalAPI.setup(null, options);
    }
  };

  $.fn.modal = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('modal-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return ModalAPI.setup(elm, options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  /* ==========================================================================
      NOTIFICATION (TOAST) API
      ========================================================================== */

  var NotificationAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      if(typeof options === 'string')
        options = {
          message: options
        };


      // Check if API already exists
      if(!Utils.isEmpty(element) && element.data('notification-api'))
      {
        var instance = element.data('notification-api');
        if(Utils.isObject(options))
          NotificationAPI._init(instance, options);
        return instance;
      }

      var instance = {
        _settings:
        {},
        _data:
        {
          notification: null,
          container: null,
          timeoutId: null
        },
        _events:
        {},
        _element: element,
        elm: function()
        {
          return instance._data.notification ? instance._data.notification[0] : null;
        },
        open: function()
        {
          return NotificationAPI.open(instance);
        },
        close: function()
        {
          return NotificationAPI.close(instance);
        },
        isOpen: function()
        {
          return NotificationAPI.isOpen(instance);
        },
        destroy: function()
        {
          return NotificationAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          NotificationAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));
          return instance;
        }
      };

      if(!Utils.isEmpty(instance._element))
      {
        instance._element.data('notification-api', instance);
      }

      NotificationAPI._init(instance, options);
      return instance;
    },

    _getNotificationContainer: function(instance)
    {
      var position = instance._settings.position || 'top-right';

      if(!instance._data.container)
      {
        var existing = $('.ui.notification-container.' + position);
        if(Utils.isEmpty(existing))
        {
          instance._data.container = $('<div>',
          {
            class: 'ui notification-container ' + position
          });
          $('body').append(instance._data.container);
        }
        else
        {
          instance._data.container = existing;
        }
      }
      return instance._data.container;
    },

    _buildNotification: function(instance)
    {
      if(instance._data.notification && instance._data.notification.parent().length > 0)
      {
        instance._data.notification.remove();
      }

      var baseClasses = 'ui message ' + instance._settings.color + ' notification';
      if(instance._settings.inverted)
      {
        baseClasses = 'ui message inverted ' + instance._settings.color + ' notification';
      }

      instance._data.notification = $('<div>',
      {
        class: baseClasses
      });
      instance._data.notification.data('notification-api', instance);

      var icon = null;
      if(instance._settings.icon)
      {
        icon = $('<i>',
        {
          class: instance._settings.icon
        });
        instance._data.notification.append(icon);
      }

      var content;

      if(instance._settings.content)
      {
        if(instance._settings.content.jquery)
        {
          content = instance._settings.content.clone(true, true);
        }
        else if(instance._settings.content.nodeType === 1)
        {
          content = $(instance._settings.content).clone(true, true);
        }
        else if(typeof instance._settings.content === 'string')
        {
          content = $('<div>',
          {
            class: 'content'
          }).html(instance._settings.content);
        }

        if(content && !content.hasClass('content'))
        {
          content.addClass('content');
        }
      }

      if(!content)
      {
        content = $('<div>',
        {
          class: 'content'
        });

        if(instance._settings.title)
        {
          $('<p>',
          {
            class: 'title',
            text: instance._settings.title
          }).appendTo(content);
        }

        if(instance._settings.message)
        {
          $('<p>',
          {
            text: instance._settings.message
          }).appendTo(content);
        }
      }

      instance._data.notification.append(content);

      var close = null;
      if(instance._settings.closable)
      {
        close = $('<button>',
        {
          class: 'close',
          type: 'button',
          'aria-label': 'Fechar notificação'
        }).html('&times;');

        instance._data.notification.append(close);

        close.off('click.notification').on('click.notification', function(e)
        {
          e.preventDefault();
          NotificationAPI.close(instance);
        });
      }

      return instance._data.notification;
    },

    close: function(instance)
    {
      if(!instance._data.notification || instance._data.notification.data('removing'))
      {
        return instance;
      }

      if(instance._data.timeoutId)
      {
        clearTimeout(instance._data.timeoutId);
        instance._data.timeoutId = null;
      }

      instance._data.notification.data('removing', true);
      instance._data.notification.removeClass('enter').addClass('leave');

      setTimeout(function()
      {
        if(instance._data.notification)
        {
          instance._data.notification.remove();
          instance._data.notification = null;
        }
      }, 220);

      return instance;
    },

    open: function(instance)
    {
      if(NotificationAPI.isOpen(instance)) return instance;

      if(!instance._data.notification)
      {
        NotificationAPI._buildNotification(instance);
      }

      var container = NotificationAPI._getNotificationContainer(instance);
      container.prepend(instance._data.notification);

      if(window.requestAnimationFrame)
      {
        window.requestAnimationFrame(function()
        {
          instance._data.notification.addClass('enter');
        });
      }
      else
      {
        instance._data.notification.addClass('enter');
      }

      if(instance._settings.timeout && instance._settings.timeout > 0)
      {
        instance._data.timeoutId = setTimeout(function()
        {
          NotificationAPI.close(instance);
        }, instance._settings.timeout);
      }

      return instance;
    },

    isOpen: function(instance)
    {
      return instance._data.notification && instance._data.notification.hasClass('enter') && !instance._data.notification.data('removing');
    },

    _init: function(instance, options)
    {
      options = options || {};

      if(instance._element && instance._element.length && !options.content)
      {
        options.content = instance._element;
      }

      options = $.extend({}, defaults.notification, options || {});

      instance._settings = {
        title: options.title !== undefined ? options.title : (instance._settings.title || ''),
        message: options.message !== undefined ? options.message : (instance._settings.message || ''),
        color: options.color !== undefined ? options.color : (instance._settings.color || ''),
        icon: options.icon !== undefined ? options.icon : (instance._settings.icon || null),
        inverted: options.inverted !== undefined ? options.inverted : (instance._settings.inverted || false),
        position: options.position !== undefined ? options.position : (instance._settings.position || 'top-right'),
        closable: options.closable !== undefined ? options.closable : (instance._settings.closable !== undefined ? instance._settings.closable : true),
        timeout: options.timeout !== undefined ? ((options.timeout === 0 || options.timeout === null) ? 0 : (options.timeout || 5000)) : (instance._settings.timeout !== undefined ? instance._settings.timeout : 5000),
        content: options.content !== undefined ? options.content : (instance._settings.content || null)
      };

      if(instance._data.notification)
      {
        NotificationAPI._buildNotification(instance);
      }
    },

    destroy: function(instance)
    {
      NotificationAPI.close(instance);
      if(instance._data.notification)
      {
        instance._data.notification.remove();
        instance._data.notification = null;
      }
      if(instance._data.timeoutId)
      {
        clearTimeout(instance._data.timeoutId);
        instance._data.timeoutId = null;
      }
      if(instance._element)
      {
        instance._element.removeData('notification-api');
      }
      return instance;
    }
  };

  $(document).on('keydown.notification', function(e)
  {
    if(e.key === 'Escape' || e.keyCode === 27)
    {
      $('.ui.notification-container').each(function()
      {
        var container = $(this);
        container.find('.ui.notification').each(function()
        {
          var notification = $(this);
          if(notification.hasClass('enter') && !notification.data('removing'))
          {
            var notifyInstance = notification.data('notification-api');
            if(notifyInstance && notifyInstance._settings.closeOnEscape && NotificationAPI.isOpen(notifyInstance))
            {
              NotificationAPI.close(notifyInstance);
            }
          }
        });
      });
    }
  });

  // Global ESC handler for modals
  $(document).on('keydown.modal', function(e)
  {
    if(e.key === 'Escape' || e.keyCode === 27)
    {
      // Close the topmost modal (last in stack) if closeOnEscape is enabled
      if(openModalsStack.length > 0)
      {
        var topModal = openModalsStack[openModalsStack.length - 1];
        if(topModal && topModal.modalInstance)
        {
          var instance = topModal.modalInstance;
          if(instance._settings.closeOnEscape && ModalAPI.isOpen(instance))
          {
            ModalAPI.close(instance);
          }
        }
      }
    }
  });

  $.notify = {
    show: function(options)
    {
      var notificationInstance = NotificationAPI.setup(null, options);
      NotificationAPI.open(notificationInstance);
      return notificationInstance;
    },
    create: function(options)
    {
      return NotificationAPI.setup(null, options);
    }
  };

  $.fn.notify = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('notification-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      var notificationInstance = NotificationAPI.setup(elm, options);
      NotificationAPI.open(notificationInstance);
      return notificationInstance;
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  /* ==========================================================================
      FORM API - Real-time field tracking and validation
      ========================================================================== */

  var FormAPI = {
    // Built-in pattern validators (special cases)
    patterns: {
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      url: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
      phone: /^\+?[\d\s\-()]+$/,
      numeric: /^\d+$/,
      alphanumeric: /^[a-zA-Z0-9]+$/
    },

    // Built-in validators
    validators: {
      required: function(value) {
        if (value === null || value === undefined) return false;
        if (typeof value === 'boolean') return value === true; // For checkboxes/toggles - must be checked
        if (typeof value === 'string') return value.trim().length > 0;
        return value !== '';
      },
      minLength: function(value, min) {
        if (!value) return true;
        return value.toString().length >= min;
      },
      maxLength: function(value, max) {
        if (!value) return true;
        return value.toString().length <= max;
      },
      min: function(value, min) {
        if (!value) return true;
        var num = parseFloat(value);
        return !isNaN(num) && num >= min;
      },
      max: function(value, max) {
        if (!value) return true;
        var num = parseFloat(value);
        return !isNaN(num) && num <= max;
      },
      contains: function(value, substring) {
        if (!value) return true;
        return value.toString().indexOf(substring) !== -1;
      },
      startsWith: function(value, prefix) {
        if (!value) return true;
        return value.toString().indexOf(prefix) === 0;
      },
      endsWith: function(value, suffix) {
        if (!value) return true;
        var str = value.toString();
        return str.lastIndexOf(suffix) === str.length - suffix.length;
      },
      integer: function(value) {
        if (!value && value !== 0) return true; // Allow empty values (use required for mandatory)
        if (typeof value === 'number') {
          return Number.isInteger(value);
        }
        var num = parseInt(value, 10);
        return !isNaN(num) && num.toString() === value.toString().trim();
      },
      decimal: function(value) {
        if (!value && value !== 0) return true; // Allow empty values (use required for mandatory)
        if (typeof value === 'number') {
          return !Number.isInteger(value);
        }
        var num = parseFloat(value);
        return !isNaN(num) && num.toString() !== parseInt(value, 10).toString();
      },
      number: function(value) {
        if (!value && value !== 0) return true; // Allow empty values (use required for mandatory)
        if (typeof value === 'number') {
          return true;
        }
        var num = parseFloat(value);
        return !isNaN(num) && isFinite(num);
      },
      minCount: function(value, min) {
        if (!value) return min <= 0;
        var count = 0;
        if (Array.isArray(value)) {
          count = value.length;
        } else if (typeof value === 'string') {
          count = value.split(',').filter(function(item) { return item.trim().length > 0; }).length;
        } else if (value !== '' && value !== null && value !== undefined) {
          count = 1;
        }
        return count >= min;
      },
      exactCount: function(value, count) {
        if (!value) return count === 0;
        var actualCount = 0;
        if (Array.isArray(value)) {
          actualCount = value.length;
        } else if (typeof value === 'string') {
          actualCount = value.split(',').filter(function(item) { return item.trim().length > 0; }).length;
        } else if (value !== '' && value !== null && value !== undefined) {
          actualCount = 1;
        }
        return actualCount === count;
      },
      maxCount: function(value, max) {
        if (!value) return true;
        var count = 0;
        if (Array.isArray(value)) {
          count = value.length;
        } else if (typeof value === 'string') {
          count = value.split(',').filter(function(item) { return item.trim().length > 0; }).length;
        } else if (value !== '' && value !== null && value !== undefined) {
          count = 1;
        }
        return count <= max;
      },
      minDate: function(value, minDate) {
        if (!value) return true;
        if (!minDate) return true;
        // Parse date strings (YYYY-MM-DD format from date inputs)
        // Compare as strings first for exact match, then use Date for proper comparison
        var valueStr = value.toString().trim();
        var minDateStr = minDate.toString().trim();
        
        // If both are in YYYY-MM-DD format, compare as strings (avoids timezone issues)
        if (/^\d{4}-\d{2}-\d{2}$/.test(valueStr) && /^\d{4}-\d{2}-\d{2}$/.test(minDateStr)) {
          return valueStr >= minDateStr;
        }
        
        // Otherwise, use Date objects for comparison
        var dateValue = new Date(valueStr);
        var minDateValue = new Date(minDateStr);
        if (isNaN(dateValue.getTime()) || isNaN(minDateValue.getTime())) return false;
        // Compare only date part (ignore time)
        dateValue.setHours(0, 0, 0, 0);
        minDateValue.setHours(0, 0, 0, 0);
        return dateValue >= minDateValue;
      },
      maxDate: function(value, maxDate) {
        if (!value) return true;
        if (!maxDate) return true;
        // Parse date strings (YYYY-MM-DD format from date inputs)
        var valueStr = value.toString().trim();
        var maxDateStr = maxDate.toString().trim();
        
        // If both are in YYYY-MM-DD format, compare as strings (avoids timezone issues)
        if (/^\d{4}-\d{2}-\d{2}$/.test(valueStr) && /^\d{4}-\d{2}-\d{2}$/.test(maxDateStr)) {
          return valueStr <= maxDateStr;
        }
        
        // Otherwise, use Date objects for comparison
        var dateValue = new Date(valueStr);
        var maxDateValue = new Date(maxDateStr);
        if (isNaN(dateValue.getTime()) || isNaN(maxDateValue.getTime())) return false;
        // Compare only date part (ignore time)
        dateValue.setHours(0, 0, 0, 0);
        maxDateValue.setHours(0, 0, 0, 0);
        return dateValue <= maxDateValue;
      },
      minTime: function(value, minTime) {
        if (!value) return true;
        if (!minTime) return true;
        // Parse time strings (HH:MM or HH:MM:SS format)
        var parseTime = function(timeStr) {
          var parts = timeStr.split(':');
          if (parts.length < 2) return null;
          var hours = parseInt(parts[0], 10);
          var minutes = parseInt(parts[1], 10);
          var seconds = parts.length > 2 ? parseInt(parts[2], 10) : 0;
          if (isNaN(hours) || isNaN(minutes) || isNaN(seconds)) return null;
          return hours * 3600 + minutes * 60 + seconds;
        };
        var valueSeconds = parseTime(value);
        var minSeconds = parseTime(minTime);
        if (valueSeconds === null || minSeconds === null) return false;
        return valueSeconds >= minSeconds;
      },
      maxTime: function(value, maxTime) {
        if (!value) return true;
        if (!maxTime) return true;
        // Parse time strings (HH:MM or HH:MM:SS format)
        var parseTime = function(timeStr) {
          var parts = timeStr.split(':');
          if (parts.length < 2) return null;
          var hours = parseInt(parts[0], 10);
          var minutes = parseInt(parts[1], 10);
          var seconds = parts.length > 2 ? parseInt(parts[2], 10) : 0;
          if (isNaN(hours) || isNaN(minutes) || isNaN(seconds)) return null;
          return hours * 3600 + minutes * 60 + seconds;
        };
        var valueSeconds = parseTime(value);
        var maxSeconds = parseTime(maxTime);
        if (valueSeconds === null || maxSeconds === null) return false;
        return valueSeconds <= maxSeconds;
      },
      minDateTime: function(value, minDateTime) {
        if (!value) return true;
        if (!minDateTime) return true;
        var dateValue = new Date(value);
        var minDateTimeValue = new Date(minDateTime);
        if (isNaN(dateValue.getTime()) || isNaN(minDateTimeValue.getTime())) return false;
        return dateValue >= minDateTimeValue;
      },
      maxDateTime: function(value, maxDateTime) {
        if (!value) return true;
        if (!maxDateTime) return true;
        var dateValue = new Date(value);
        var maxDateTimeValue = new Date(maxDateTime);
        if (isNaN(dateValue.getTime()) || isNaN(maxDateTimeValue.getTime())) return false;
        return dateValue <= maxDateTimeValue;
      },
      pattern: function(value, pattern) {
        if (!value) return true;
        // Check if it's a special pattern name (like "email")
        if (typeof pattern === 'string' && FormAPI.patterns[pattern]) {
          return FormAPI.patterns[pattern].test(value);
        }
        // Check if it's already a RegExp
        if (pattern instanceof RegExp) {
          return pattern.test(value);
        }
        // Try to create a RegExp from string
        try {
          var regex = new RegExp(pattern);
          return regex.test(value);
        } catch (e) {
          return false;
        }
      },
      custom: function(value, validator, fieldName) {
        if (typeof validator === 'function') {
          var result = validator(fieldName, value);
          
          // Support object return format: { valid: true/false, message: 'error message' }
          if (result && typeof result === 'object') {
            return result.valid === true;
          }
          
          // Support boolean return format
          return result === true;
        }
        return true;
      },
      
      // Helper to extract custom validator message if result is an object
      _getCustomValidatorMessage: function(validator, fieldName, value) {
        if (typeof validator === 'function') {
          var result = validator(fieldName, value);
          if (result && typeof result === 'object' && result.message) {
            return result.message;
          }
        }
        return null;
      }
    },


    setup: function(element, options) {
      element = Utils.toElement(element);
      options = options || {};

      if (!Utils.isEmpty(element) && element.data('form-api')) {
        var instance = element.data('form-api');
        if (Utils.isObject(options)) {
          FormAPI._init(instance, options);
        }
        return instance;
      }

      var instance = {
        _settings: {},
        _data: {
          fields: {},
          values: {},
          errors: {},
          touched: {}
        },
        _element: element,
        validate: function() {
          return FormAPI.validate(instance);
        },
        validateField: function(fieldName) {
          return FormAPI.validateField(instance, fieldName);
        },
        getValue: function(fieldName) {
          return FormAPI.getValue(instance, fieldName);
        },
        getValues: function() {
          return FormAPI.getValues(instance);
        },
        val: function() {
          return FormAPI.getValues(instance);
        },
        setValue: function(fieldName, value) {
          return FormAPI.setValue(instance, fieldName, value);
        },
        clearErrors: function() {
          return FormAPI.clearErrors(instance);
        },
        getErrors: function() {
          return FormAPI.getErrors(instance);
        },
        isValid: function() {
          return FormAPI.isValid(instance);
        },
        reset: function() {
          return FormAPI.reset(instance);
        },
        submit: function() {
          return FormAPI.submit(instance);
        }
      };

      if (!Utils.isEmpty(instance._element)) {
        instance._element.data('form-api', instance);
      }

      FormAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options) {
      // Extract messages from rules if they're in inline format
      var rules = options.rules || {};
      
      // Process rules to extract inline messages and normalize format
      var processedRules = {};
      var extractedMessages = {};
      
      for (var fieldName in rules) {
        var fieldRules = rules[fieldName];
        processedRules[fieldName] = {};
        extractedMessages[fieldName] = extractedMessages[fieldName] || {};
        
        for (var ruleName in fieldRules) {
          var ruleValue = fieldRules[ruleName];
          
          // Check if rule is in inline format with message: { value: ..., message: ... }
          if (ruleValue && typeof ruleValue === 'object' && !Array.isArray(ruleValue) && !(ruleValue instanceof RegExp)) {
            if (ruleValue.value !== undefined) {
              processedRules[fieldName][ruleName] = ruleValue.value;
              if (ruleValue.message) {
                extractedMessages[fieldName][ruleName] = ruleValue.message;
              }
            } else {
              // Not an inline message format, keep as is
              processedRules[fieldName][ruleName] = ruleValue;
            }
          } else {
            // Regular rule value format
            processedRules[fieldName][ruleName] = ruleValue;
          }
        }
      }

      instance._settings = $.extend(true, {}, {
        errorClass: options.errorClass || 'error',
        successClass: options.successClass || 'success',
        errorMessageClass: options.errorMessageClass || 'error-message',
        validateOnChange: options.validateOnChange !== false,
        validateOnBlur: options.validateOnBlur !== false,
        showSuccess: options.showSuccess === true,
        preventReload: options.preventReload !== false,
        onFieldChange: options.onFieldChange || null,
        onFieldBlur: options.onFieldBlur || null,
        onValidate: options.onValidate || null,
        onError: options.onError || null,
        onSuccess: options.onSuccess || null
      }, options);
      
      // Set processed rules and messages (after extend to ensure they're not overridden)
      instance._settings.rules = processedRules;
      instance._settings.messages = extractedMessages;

      FormAPI._setupFields(instance);
      FormAPI._attachEventListeners(instance);
    },

    _setupFields: function(instance) {
      var $form = instance._element;
      instance._data.fields = {};
      instance._data.values = {};

      // First, find component wrappers (searchable, dropdown, toggle, checkbox, radio, datepicker, timepicker, datetimepicker)
      // This prevents processing inputs inside components twice
      $form.find('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').each(function() {
        var $component = $(this);
        var name = '';
        var $actualField = null;
        
        // Handle different component types
        if ($component.hasClass('searchable') || $component.hasClass('dropdown')) {
          // For searchable/dropdown, use the component wrapper itself
          var $input = $component.find('input').first();
          name = $input.attr('name') || $input.attr('id') || $component.attr('data-name') || '';
          $actualField = $component; // Store the component wrapper
        } else if ($component.hasClass('datepicker') || $component.hasClass('timepicker') || $component.hasClass('datetimepicker')) {
          // For date/time/datetime pickers, use the input inside
          $actualField = $component.find('input').first();
          name = $actualField.length ? ($actualField.attr('name') || $actualField.attr('id') || '') : '';
        } else if ($component.hasClass('toggle')) {
          // For toggle, use the checkbox inside
          $actualField = $component.find('input[type="checkbox"]').first();
          name = $actualField.length ? ($actualField.attr('name') || $actualField.attr('id') || '') : '';
        } else if ($component.hasClass('checkbox')) {
          // For checkbox component, use the checkbox input inside
          $actualField = $component.find('input[type="checkbox"]').first();
          name = $actualField.length ? ($actualField.attr('name') || $actualField.attr('id') || '') : '';
        } else if ($component.hasClass('radio')) {
          // For radio component, use the radio input inside
          $actualField = $component.find('input[type="radio"]').first();
          name = $actualField.length ? ($actualField.attr('name') || $actualField.attr('id') || '') : '';
        }
        
        if (!name || !$actualField || !$actualField.length) return;

        instance._data.fields[name] = $actualField;
        instance._data.values[name] = FormAPI._getFieldValue($actualField, $component);
        instance._data.touched[name] = false;

        // Auto-detect rules from HTML5 attributes if not provided
        // Use the actual input field for attribute detection
        var $fieldForAttrs = $actualField.is('input, textarea, select') ? $actualField : $component.find('input, textarea, select').first();
        if (!instance._settings.rules[name] && $fieldForAttrs.length) {
          var fieldRules = {};
          if ($fieldForAttrs.attr('required')) fieldRules.required = true;
          if ($fieldForAttrs.attr('minlength')) fieldRules.minLength = parseInt($fieldForAttrs.attr('minlength'));
          if ($fieldForAttrs.attr('maxlength')) fieldRules.maxLength = parseInt($fieldForAttrs.attr('maxlength'));
          if ($fieldForAttrs.attr('min')) fieldRules.min = parseFloat($fieldForAttrs.attr('min'));
          if ($fieldForAttrs.attr('max')) fieldRules.max = parseFloat($fieldForAttrs.attr('max'));
          if ($fieldForAttrs.attr('pattern')) fieldRules.pattern = $fieldForAttrs.attr('pattern');
          // Auto-detect email from type attribute - use pattern: 'email'
          if ($fieldForAttrs.attr('type') === 'email') fieldRules.pattern = 'email';
          if ($fieldForAttrs.data('validate-required')) fieldRules.required = true;
          if ($fieldForAttrs.data('validate-pattern')) {
            var patternValue = $fieldForAttrs.data('validate-pattern');
            // Support special pattern names like 'email' or actual regex
            fieldRules.pattern = patternValue;
          }
          if ($fieldForAttrs.data('validate-min-length')) fieldRules.minLength = parseInt($fieldForAttrs.data('validate-min-length'));
          if ($fieldForAttrs.data('validate-max-length')) fieldRules.maxLength = parseInt($fieldForAttrs.data('validate-max-length'));
          if ($fieldForAttrs.data('validate-custom')) {
            var customValidator = $fieldForAttrs.data('validate-custom');
            if (typeof window[customValidator] === 'function') {
              fieldRules.custom = window[customValidator];
            }
          }
          if (Object.keys(fieldRules).length > 0) {
            instance._settings.rules[name] = fieldRules;
          }
        }
      });
      
      // Then, find regular inputs, textareas, selects that are NOT inside component wrappers
      $form.find('input, textarea, select').each(function() {
        var $field = $(this);
        
        // Skip if this input is already inside a component wrapper we've processed
        if ($field.closest('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').length) {
          return;
        }
        
        var name = $field.attr('name') || $field.attr('id') || '';
        if (!name) return;
        
        // Skip if we already have this field (from component wrapper)
        if (instance._data.fields[name]) return;

        instance._data.fields[name] = $field;
        instance._data.values[name] = FormAPI._getFieldValue($field, null);
        instance._data.touched[name] = false;

        // Auto-detect rules from HTML5 attributes if not provided
        if (!instance._settings.rules[name]) {
          var fieldRules = {};
          if ($field.attr('required')) fieldRules.required = true;
          if ($field.attr('minlength')) fieldRules.minLength = parseInt($field.attr('minlength'));
          if ($field.attr('maxlength')) fieldRules.maxLength = parseInt($field.attr('maxlength'));
          if ($field.attr('min')) fieldRules.min = parseFloat($field.attr('min'));
          if ($field.attr('max')) fieldRules.max = parseFloat($field.attr('max'));
          if ($field.attr('pattern')) fieldRules.pattern = $field.attr('pattern');
          // Auto-detect email from type attribute - use pattern: 'email'
          if ($field.attr('type') === 'email') fieldRules.pattern = 'email';
          if ($field.data('validate-required')) fieldRules.required = true;
          if ($field.data('validate-pattern')) {
            var patternValue = $field.data('validate-pattern');
            // Support special pattern names like 'email' or actual regex
            fieldRules.pattern = patternValue;
          }
          if ($field.data('validate-min-length')) fieldRules.minLength = parseInt($field.data('validate-min-length'));
          if ($field.data('validate-max-length')) fieldRules.maxLength = parseInt($field.data('validate-max-length'));
          if ($field.data('validate-custom')) {
            var customValidator = $field.data('validate-custom');
            if (typeof window[customValidator] === 'function') {
              fieldRules.custom = window[customValidator];
            }
          }
          if (Object.keys(fieldRules).length > 0) {
            instance._settings.rules[name] = fieldRules;
          }
        }
      });
    },

    _attachEventListeners: function(instance) {
      var $form = instance._element;
      
      // Ensure we have a form element
      if (!$form || !$form.length) {
        console.warn('FormAPI: Form element not found');
        return;
      }
      
      // Check if it's actually a form element
      if (!$form.is('form')) {
        console.warn('FormAPI: Element is not a form tag', $form);
      }

      // Track all field changes
      $form.on('input change', 'input, textarea, select', function() {
        var $field = $(this);
        var fieldName = $field.attr('name') || $field.attr('id') || '';
        if (!fieldName) return;

        // Find component wrapper if it exists
        var $component = $field.closest('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
        if (!$component.length) {
          $component = $field.closest('.ui.field').find('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio').first();
        }

        var oldValue = instance._data.values[fieldName];
        var newValue = FormAPI._getFieldValue($field, $component.length ? $component : null);
        instance._data.values[fieldName] = newValue;

        // Call onFieldChange callback
        if (typeof instance._settings.onFieldChange === 'function') {
          instance._settings.onFieldChange.call(instance, fieldName, newValue, oldValue);
        }
        Utils.callEvent(instance._element, 'fieldChange', instance._settings.onFieldChange, instance, fieldName, newValue, oldValue);

        // Validate on change if enabled
        if (instance._settings.validateOnChange) {
          FormAPI.validateField(instance, fieldName);
        }
        
        // Update visibility of dependent fields
        FormAPI._updateDependentFields(instance, fieldName);
      });

      // Validate on blur if enabled
      if (instance._settings.validateOnBlur) {
        $form.on('blur', 'input, textarea, select', function() {
          var $field = $(this);
          var fieldName = $field.attr('name') || $field.attr('id') || '';
          if (!fieldName) return;

          // Find component wrapper if it exists
          var $component = $field.closest('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
          if (!$component.length) {
            $component = $field.closest('.ui.field').find('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio').first();
          }

          instance._data.touched[fieldName] = true;
          FormAPI.validateField(instance, fieldName);

          if (typeof instance._settings.onFieldBlur === 'function') {
            instance._settings.onFieldBlur.call(instance, fieldName, FormAPI._getFieldValue($field, $component.length ? $component : null));
          }
          Utils.callEvent(instance._element, 'fieldBlur', instance._settings.onFieldBlur, instance, fieldName);
        });
      }
      
      // Track changes for toggle, checkbox, radio components (for form validation only)
      $form.on('change', '.ui.toggle input, .ui.checkbox input, .ui.radio input', function() {
        var $field = $(this);
        var fieldName = $field.attr('name') || $field.attr('id') || '';
        if (!fieldName) return;

        var $component = $field.closest('.ui.toggle, .ui.checkbox, .ui.radio').first();
        var oldValue = instance._data.values[fieldName];
        var newValue = FormAPI._getFieldValue($field, $component);
        instance._data.values[fieldName] = newValue;

        // Call onFieldChange callback
        if (typeof instance._settings.onFieldChange === 'function') {
          instance._settings.onFieldChange.call(instance, fieldName, newValue, oldValue);
        }
        Utils.callEvent(instance._element, 'fieldChange', instance._settings.onFieldChange, instance, fieldName, newValue, oldValue);

        // Validate on change if enabled
        if (instance._settings.validateOnChange) {
          FormAPI.validateField(instance, fieldName);
        }
        
        // Update visibility of dependent fields
        FormAPI._updateDependentFields(instance, fieldName);
      });

      // Attach submit handler
      FormAPI._attachSubmitHandler(instance);
      
      // Initialize field visibility based on initial conditions
      FormAPI._initializeFieldVisibility(instance);
    },

    _attachSubmitHandler: function(instance) {
      var $form = instance._element;
      if (!$form || !$form.length) return;

      // Validate all fields on form submit
      // Use namespaced event to avoid conflicts and ensure it's attached
      $form.off('submit.formapi');
      $form.on('submit.formapi', function(e) {
        // Mark all fields with rules as touched so errors will show
        for (var fieldName in instance._settings.rules) {
          instance._data.touched[fieldName] = true;
        }
        
        // Validate entire form (this will update values and show all errors)
        var isValid = FormAPI.validate(instance);
        
        // Prevent form submission if invalid
        if (!isValid) {
          e.preventDefault();
          e.stopPropagation();
          
          // Scroll to first error field
          var $firstErrorField = null;
          for (var fieldName in instance._data.errors) {
            var $field = instance._data.fields[fieldName];
            if ($field && $field.length) {
              // Find the visible field wrapper (.ui.field) for proper scrolling
              var $fieldWrapper = $field.closest('.ui.field');
              $firstErrorField = $fieldWrapper.length ? $fieldWrapper : $field;
              break;
            }
          }
          if ($firstErrorField && $firstErrorField.length) {
            $('html, body').animate({
              scrollTop: $firstErrorField.offset().top - 100
            }, 300);
          }
          
          return false;
        }
        
        // If valid and preventReload is enabled, prevent default form submission
        if (isValid && instance._settings.preventReload) {
          e.preventDefault();
          e.stopPropagation();
        }
      });
    },

    _getFieldValue: function($field, $component) {
      // Handle searchable component
      if ($component && ($component.hasClass('searchable') || $component.hasClass('dropdown'))) {
        var searchableApi = $component.data('searchable-api');
        var dropdownApi = $component.data('dropdown-api');
        if (searchableApi && typeof searchableApi.val === 'function') {
          var value = searchableApi.val();
          return value !== null && value !== undefined ? value : '';
        }
        if (dropdownApi && typeof dropdownApi.val === 'function') {
          var value = dropdownApi.val();
          return value !== null && value !== undefined ? value : '';
        }
        // Fallback to input value
        var $input = $component.find('input').first();
        return $input.length ? ($input.val() || '') : '';
      }
      
      // Handle toggle component
      if ($component && $component.hasClass('toggle')) {
        return $field.is(':checked');
      }
      
      // Handle checkbox component
      if ($component && $component.hasClass('checkbox')) {
        return $field.is(':checked');
      }
      
      // Handle radio component
      if ($component && $component.hasClass('radio')) {
        var $form = $field.closest('form');
        var radioValue = $form.find('[name="' + $field.attr('name') + '"]:checked').val();
        return radioValue !== undefined ? radioValue : null;
      }
      
      // Handle regular checkbox
      var type = $field.attr('type');
      if (type === 'checkbox') {
        return $field.is(':checked');
      }
      
      // Handle regular radio
      var $form = $field.closest('form');
      if (type === 'radio') {
        var radioValue = $form.find('[name="' + $field.attr('name') + '"]:checked').val();
        return radioValue !== undefined ? radioValue : null;
      }
      
      // Handle date, time, and datetime pickers
      if ($component && ($component.hasClass('datepicker') || $component.hasClass('timepicker') || $component.hasClass('datetimepicker'))) {
        var $input = $component.find('input').first();
        if ($input.length) {
          var pickerValue = $input.val();
          return pickerValue !== null && pickerValue !== undefined ? pickerValue : '';
        }
      }
      
      // Handle regular date/time/datetime inputs
      var inputType = $field.attr('type');
      if (inputType === 'date' || inputType === 'time' || inputType === 'datetime-local') {
        return $field.val() || '';
      }
      
      // Handle spinner (number input) and other regular inputs
      return $field.val() || '';
    },

    _showError: function(instance, fieldName, messages) {
      var $field = instance._data.fields[fieldName];
      if (!$field || !$field.length) return;

      // Handle both single message string and array of messages
      var errorMessages = Array.isArray(messages) ? messages : [messages];

      // Get form element
      var $form = instance._element;

      // Find component wrapper (input, toggle, checkbox, radio, field)
      var $inputWrapper = $field.closest('.ui.input');
      var $componentWrapper = $field.closest('.ui.toggle, .ui.checkbox, .ui.radio');
      var $fieldWrapper = $field.closest('.ui.field');
      
      if (!$inputWrapper.length && $fieldWrapper.length) {
        $inputWrapper = $fieldWrapper.find('.ui.input').first();
      }
      
      // Remove success class if present
      if (instance._settings.successClass) {
        if ($inputWrapper.length) {
          $inputWrapper.removeClass(instance._settings.successClass);
        }
        if ($componentWrapper.length) {
          $componentWrapper.removeClass(instance._settings.successClass);
        }
        if ($fieldWrapper.length) {
          $fieldWrapper.removeClass(instance._settings.successClass);
        }
        $field.removeClass(instance._settings.successClass);
      }
      
      // For radio buttons, apply error to all radios in the same group (same name)
      var isRadio = $field.attr('type') === 'radio';
      var radioName = isRadio ? $field.attr('name') : null;
      
      if (isRadio && radioName) {
        // Find all radio buttons with the same name in the form
        $form.find('input[type="radio"][name="' + radioName + '"]').each(function() {
          var $radioField = $(this);
          var $radioComponent = $radioField.closest('.ui.radio');
          var $radioFieldWrapper = $radioField.closest('.ui.field');
          
          // Add error class to radio component and field wrapper
          if ($radioComponent.length) {
            $radioComponent.addClass(instance._settings.errorClass);
          }
          if ($radioFieldWrapper.length) {
            $radioFieldWrapper.addClass(instance._settings.errorClass);
          }
          $radioField.addClass(instance._settings.errorClass);
        });
      } else {
        // For non-radio fields, apply error normally
        if ($inputWrapper.length) {
          $inputWrapper.addClass(instance._settings.errorClass);
        }
        if ($componentWrapper.length) {
          $componentWrapper.addClass(instance._settings.errorClass);
        }
        if ($fieldWrapper.length) {
          $fieldWrapper.addClass(instance._settings.errorClass);
        }
        $field.addClass(instance._settings.errorClass);
      }

      // For radio buttons, find the radio-group container or the first field wrapper
      // For other fields, find the field container
      var $fieldContainer = null;
      if (isRadio && radioName) {
        // For radio groups, find the radio-group container or the first radio's field wrapper
        var $firstRadio = $form.find('input[type="radio"][name="' + radioName + '"]').first();
        var $radioGroup = $firstRadio.closest('.ui.radio-group, .ui.field');
        $fieldContainer = $radioGroup.length ? $radioGroup : $firstRadio.closest('.ui.field');
      } else {
        // For non-radio fields, find the field container normally
        $fieldContainer = $field.closest('.ui.field');
        if (!$fieldContainer.length) {
          $fieldContainer = $inputWrapper.length ? $inputWrapper : $field.parent();
        }
      }
      
      if ($fieldContainer.length) {
        var $errorMsg = $fieldContainer.find('.' + instance._settings.errorMessageClass).first();
        if (!$errorMsg.length) {
          $errorMsg = $('<span class="' + instance._settings.errorMessageClass + '"></span>');
          $fieldContainer.append($errorMsg);
        }
        
        // Show all error messages (join with line breaks or show as list)
        if (errorMessages.length > 1) {
          $errorMsg.html(errorMessages.map(function(msg) {
            return '<div>' + msg + '</div>';
          }).join(''));
        } else {
          $errorMsg.text(errorMessages[0]);
        }
        $errorMsg.show();
      }
    },

    _clearError: function(instance, fieldName) {
      var $field = instance._data.fields[fieldName];
      if (!$field || !$field.length) return;

      // Get form element
      var $form = instance._element;

      // Find component wrapper (input, toggle, checkbox, radio, field)
      var $inputWrapper = $field.closest('.ui.input');
      var $componentWrapper = $field.closest('.ui.toggle, .ui.checkbox, .ui.radio');
      var $fieldWrapper = $field.closest('.ui.field');
      
      if (!$inputWrapper.length && $fieldWrapper.length) {
        $inputWrapper = $fieldWrapper.find('.ui.input').first();
      }
      
      // For radio buttons, remove error from all radios in the same group (same name)
      var isRadio = $field.attr('type') === 'radio';
      var radioName = isRadio ? $field.attr('name') : null;
      
      // Remove success class if present (for all radios in group if radio)
      if (instance._settings.successClass) {
        if (isRadio && radioName) {
          // Remove success from all radios in the same group
          $form.find('input[type="radio"][name="' + radioName + '"]').each(function() {
            var $radioField = $(this);
            var $radioComponent = $radioField.closest('.ui.radio');
            var $radioFieldWrapper = $radioField.closest('.ui.field');
            
            if ($radioComponent.length) {
              $radioComponent.removeClass(instance._settings.successClass);
            }
            if ($radioFieldWrapper.length) {
              $radioFieldWrapper.removeClass(instance._settings.successClass);
            }
            $radioField.removeClass(instance._settings.successClass);
          });
        } else {
          // Remove success from non-radio fields normally
          if ($inputWrapper.length) {
            $inputWrapper.removeClass(instance._settings.successClass);
          }
          if ($componentWrapper.length) {
            $componentWrapper.removeClass(instance._settings.successClass);
          }
          if ($fieldWrapper.length) {
            $fieldWrapper.removeClass(instance._settings.successClass);
          }
          $field.removeClass(instance._settings.successClass);
        }
      }
      
      // Remove error class (for all radios in group if radio)
      if (isRadio && radioName) {
        // Find all radio buttons with the same name in the form
        $form.find('input[type="radio"][name="' + radioName + '"]').each(function() {
          var $radioField = $(this);
          var $radioComponent = $radioField.closest('.ui.radio');
          var $radioFieldWrapper = $radioField.closest('.ui.field');
          
          // Remove error class from radio component and field wrapper
          if ($radioComponent.length) {
            $radioComponent.removeClass(instance._settings.errorClass);
          }
          if ($radioFieldWrapper.length) {
            $radioFieldWrapper.removeClass(instance._settings.errorClass);
          }
          $radioField.removeClass(instance._settings.errorClass);
        });
      } else {
        // For non-radio fields, remove error normally
        if ($inputWrapper.length) {
          $inputWrapper.removeClass(instance._settings.errorClass);
        }
        if ($componentWrapper.length) {
          $componentWrapper.removeClass(instance._settings.errorClass);
        }
        if ($fieldWrapper.length) {
          $fieldWrapper.removeClass(instance._settings.errorClass);
        }
        $field.removeClass(instance._settings.errorClass);
      }
      
      // Optionally add success class if enabled and field has rules
      if (instance._settings.showSuccess && instance._settings.rules[fieldName]) {
        var hasValue = instance._data.values[fieldName] !== null && instance._data.values[fieldName] !== undefined && instance._data.values[fieldName] !== '';
        if (hasValue) {
          if (isRadio && radioName) {
            // For radio buttons, apply success to all radios in the same group
            var $form = instance._element;
            $form.find('input[type="radio"][name="' + radioName + '"]').each(function() {
              var $radioField = $(this);
              var $radioComponent = $radioField.closest('.ui.radio');
              var $radioFieldWrapper = $radioField.closest('.ui.field');
              
              if ($radioComponent.length) {
                $radioComponent.addClass(instance._settings.successClass);
              }
              if ($radioFieldWrapper.length) {
                $radioFieldWrapper.addClass(instance._settings.successClass);
              }
              $radioField.addClass(instance._settings.successClass);
            });
          } else {
            // For non-radio fields, apply success normally
            if ($inputWrapper.length) {
              $inputWrapper.addClass(instance._settings.successClass);
            }
            if ($componentWrapper.length) {
              $componentWrapper.addClass(instance._settings.successClass);
            }
            if ($fieldWrapper.length) {
              $fieldWrapper.addClass(instance._settings.successClass);
            }
            $field.addClass(instance._settings.successClass);
          }
        }
      }

      // For radio buttons, find the radio-group container or the first field wrapper
      // For other fields, find the field container
      var $fieldContainer = null;
      if (isRadio && radioName) {
        // For radio groups, find the radio-group container or the first radio's field wrapper
        var $form = instance._element;
        var $firstRadio = $form.find('input[type="radio"][name="' + radioName + '"]').first();
        var $radioGroup = $firstRadio.closest('.ui.radio-group, .ui.field');
        $fieldContainer = $radioGroup.length ? $radioGroup : $firstRadio.closest('.ui.field');
      } else {
        // For non-radio fields, find the field container normally
        $fieldContainer = $field.closest('.ui.field');
      }
      
      if ($fieldContainer.length) {
        $fieldContainer.find('.' + instance._settings.errorMessageClass).hide();
      }
    },

    validateField: function(instance, fieldName) {
      var rules = instance._settings.rules[fieldName];
      if (!rules) return true;

      var $field = instance._data.fields[fieldName];
      if (!$field || !$field.length) return true;
      
      // Check if field is visible - don't validate hidden fields
      if (!FormAPI._isFieldVisible(instance, fieldName)) {
        // Clear any existing errors for hidden fields
        FormAPI._clearError(instance, fieldName);
        delete instance._data.errors[fieldName];
        return true;
      }
      
      // Check conditional validation (if conditions)
      if (rules.if && !FormAPI._checkConditions(instance, rules.if)) {
        // Conditions not met - skip validation for this field
        FormAPI._clearError(instance, fieldName);
        delete instance._data.errors[fieldName];
        return true;
      }

      // Ensure we have the latest value
      // Find the component wrapper if it exists
      var $component = $field.closest('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
      if (!$component.length) {
        $component = $field.closest('.ui.field').find('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
      }
      instance._data.values[fieldName] = FormAPI._getFieldValue($field, $component.length ? $component : null);
      var value = instance._data.values[fieldName];
      var errors = [];

      for (var ruleName in rules) {
        // Skip if it's a message key (backward compatibility)
        if (ruleName.indexOf('.message') !== -1) continue;
        
        // Rules are already processed in _init, so ruleValue is the actual value (not an object)
        var ruleValue = rules[ruleName];
        
        var isValid = true;
        var validator = FormAPI.validators[ruleName];
        
        var customMessage = null;
        
        if (validator) {
          if (ruleName === 'pattern') {
            isValid = validator(value, ruleValue);
          } else if (ruleName === 'custom') {
            isValid = validator(value, ruleValue, fieldName);
            // Check if custom validator returned a message
            customMessage = FormAPI.validators._getCustomValidatorMessage(ruleValue, fieldName, value);
          } else if (ruleName === 'minLength' || ruleName === 'maxLength' || ruleName === 'min' || ruleName === 'max' || ruleName === 'minEntries' || ruleName === 'contains' || ruleName === 'startsWith' || ruleName === 'endsWith' || ruleName === 'minCount' || ruleName === 'exactCount' || ruleName === 'maxCount' || ruleName === 'minDate' || ruleName === 'maxDate' || ruleName === 'minTime' || ruleName === 'maxTime' || ruleName === 'minDateTime' || ruleName === 'maxDateTime') {
            // Handle function values for date/time rules (dynamic validation)
            var actualRuleValue = ruleValue;
            if (typeof ruleValue === 'function') {
              actualRuleValue = ruleValue(fieldName, value, instance);
              if (actualRuleValue === true || actualRuleValue === null || actualRuleValue === undefined) {
                isValid = true; // Function returned true/null/undefined = skip validation
                continue;
              }
            }
            isValid = validator(value, actualRuleValue);
            
            // Store actualRuleValue for error message formatting
            if (!isValid) {
              // Use actualRuleValue for error message formatting instead of function
              var message = customMessage || FormAPI._getErrorMessage(instance, fieldName, ruleName, actualRuleValue);
              errors.push(message);
            }
          } else {
            isValid = validator(value);
          }
        } else if (typeof ruleValue === 'function') {
          // Direct function validator - support custom format
          var result = ruleValue(fieldName, value);
          if (result && typeof result === 'object') {
            isValid = result.valid === true;
            customMessage = result.message || null;
          } else {
            isValid = result === true;
          }
        } else if (ruleValue === true) {
          isValid = FormAPI.validators[ruleName](value);
        }

        if (!isValid && (ruleName !== 'minDate' && ruleName !== 'maxDate' && ruleName !== 'minTime' && ruleName !== 'maxTime' && ruleName !== 'minDateTime' && ruleName !== 'maxDateTime')) {
          // Use custom message if provided, otherwise get default message
          // (Date/time rules handle their own error messages above)
          var message = customMessage || FormAPI._getErrorMessage(instance, fieldName, ruleName, ruleValue);
          errors.push(message);
        }
      }

      if (errors.length > 0) {
        instance._data.errors[fieldName] = errors;
        // Show all errors for this field
        FormAPI._showError(instance, fieldName, errors);
        return false;
      } else {
        delete instance._data.errors[fieldName];
        FormAPI._clearError(instance, fieldName);
        return true;
      }
    },

    // Check if conditions are met for conditional validation or visibility
    _checkConditions: function(instance, conditions) {
      if (!conditions || typeof conditions !== 'object') {
        return true; // No conditions = always true
      }
      
      // Check if ALL conditions must be met (AND logic by default)
      // Support OR logic by having an array of condition objects
      if (Array.isArray(conditions)) {
        // OR logic - at least one condition set must be true
        for (var i = 0; i < conditions.length; i++) {
          if (FormAPI._checkConditionSet(instance, conditions[i])) {
            return true;
          }
        }
        return false;
      } else {
        // AND logic - all conditions must be true
        return FormAPI._checkConditionSet(instance, conditions);
      }
    },
    
    _checkConditionSet: function(instance, conditions) {
      // Handle function condition directly
      if (typeof conditions === 'function') {
        return conditions(instance);
      }
      
      if (!conditions || typeof conditions !== 'object') {
        return true;
      }
      
      for (var fieldName in conditions) {
        var condition = conditions[fieldName];
        var fieldValue = FormAPI.getValue(instance, fieldName);
        var conditionMet = false;
        
        // Handle function condition
        if (typeof condition === 'function') {
          conditionMet = condition(fieldName, fieldValue, instance);
        } else if (condition && typeof condition === 'object') {
          // Check value equality
          if (condition.value !== undefined) {
            var expectedValue = condition.value;
            // Handle array comparison for multiple select
            if (Array.isArray(fieldValue) && Array.isArray(expectedValue)) {
              conditionMet = JSON.stringify(fieldValue.sort()) === JSON.stringify(expectedValue.sort());
            } else if (Array.isArray(fieldValue)) {
              conditionMet = fieldValue.indexOf(expectedValue) !== -1;
            } else {
              conditionMet = fieldValue == expectedValue; // Use == for type coercion
            }
          }
          
          // Check if field is required/filled
          if (condition.required !== undefined) {
            var isFilled = fieldValue !== null && fieldValue !== undefined && fieldValue !== '';
            if (Array.isArray(fieldValue)) {
              isFilled = fieldValue.length > 0;
            } else if (typeof fieldValue === 'boolean') {
              isFilled = fieldValue === true;
            }
            conditionMet = condition.required ? isFilled : !isFilled;
          }
          
          // Check if field equals any of the values (IN operation)
          if (condition.in !== undefined) {
            var checkValues = Array.isArray(condition.in) ? condition.in : [condition.in];
            if (Array.isArray(fieldValue)) {
              // Check if any of the field values are in the checkValues array
              conditionMet = fieldValue.some(function(v) {
                return checkValues.indexOf(v) !== -1;
              });
            } else {
              conditionMet = checkValues.indexOf(fieldValue) !== -1;
            }
          }
          
          // Check if field is not in values (NOT IN operation)
          if (condition.notIn !== undefined) {
            var excludeValues = Array.isArray(condition.notIn) ? condition.notIn : [condition.notIn];
            if (Array.isArray(fieldValue)) {
              conditionMet = !fieldValue.some(function(v) {
                return excludeValues.indexOf(v) !== -1;
              });
            } else {
              conditionMet = excludeValues.indexOf(fieldValue) === -1;
            }
          }
        }
        
        // If this condition is not met, return false (AND logic)
        if (!conditionMet) {
          return false;
        }
      }
      
      return true; // All conditions met
    },
    
    // Check if a field is visible based on its show conditions
    _isFieldVisible: function(instance, fieldName) {
      var rules = instance._settings.rules[fieldName];
      if (!rules || !rules.show) {
        return true; // No show condition = always visible
      }
      
      return FormAPI._checkConditions(instance, rules.show);
    },
    
    // Update field visibility based on conditions
    _updateFieldVisibility: function(instance, fieldName) {
      var $field = instance._data.fields[fieldName];
      if (!$field || !$field.length) return;
      
      var $fieldWrapper = $field.closest('.ui.field');
      if (!$fieldWrapper.length) {
        $fieldWrapper = $field.closest('.ui.input, .ui.checkbox, .ui.radio, .ui.toggle');
        if (!$fieldWrapper.length) {
          $fieldWrapper = $field; // Fallback to field itself
        }
      }
      
      var isVisible = FormAPI._isFieldVisible(instance, fieldName);
      
      if (isVisible) {
        $fieldWrapper.show().removeClass('hidden');
        $field.prop('disabled', false).removeAttr('disabled');
      } else {
        $fieldWrapper.hide().addClass('hidden');
        $field.prop('disabled', true);
        // Clear value and errors when hidden
        instance._data.values[fieldName] = null;
        FormAPI._clearError(instance, fieldName);
        delete instance._data.errors[fieldName];
      }
    },
    
    // Update visibility of all fields that depend on the changed field
    _updateDependentFields: function(instance, changedFieldName) {
      var rules = instance._settings.rules;
      for (var fieldName in rules) {
        var fieldRules = rules[fieldName];
        if (fieldRules && (fieldRules.show || fieldRules.if)) {
          // Check if this field's conditions depend on the changed field
          var conditions = fieldRules.show || fieldRules.if;
          var dependsOnChanged = false;
          
          if (typeof conditions === 'object' && !Array.isArray(conditions)) {
            dependsOnChanged = conditions.hasOwnProperty(changedFieldName);
          } else if (Array.isArray(conditions)) {
            // Check all OR conditions
            for (var i = 0; i < conditions.length; i++) {
              if (conditions[i] && conditions[i].hasOwnProperty(changedFieldName)) {
                dependsOnChanged = true;
                break;
              }
            }
          }
          
          if (dependsOnChanged) {
            // Update visibility (without recursive call)
            var $depField = instance._data.fields[fieldName];
            if ($depField && $depField.length) {
              var $depFieldWrapper = $depField.closest('.ui.field');
              if (!$depFieldWrapper.length) {
                $depFieldWrapper = $depField.closest('.ui.input, .ui.checkbox, .ui.radio, .ui.toggle');
                if (!$depFieldWrapper.length) {
                  $depFieldWrapper = $depField;
                }
              }
              
              var depIsVisible = FormAPI._isFieldVisible(instance, fieldName);
              
              if (depIsVisible) {
                $depFieldWrapper.show().removeClass('hidden');
                $depField.prop('disabled', false).removeAttr('disabled');
              } else {
                $depFieldWrapper.hide().addClass('hidden');
                $depField.prop('disabled', true);
                // Clear value and errors when hidden
                instance._data.values[fieldName] = null;
                FormAPI._clearError(instance, fieldName);
                delete instance._data.errors[fieldName];
              }
            }
          }
        }
      }
    },
    
    // Initialize field visibility for all fields with show conditions
    _initializeFieldVisibility: function(instance) {
      var rules = instance._settings.rules;
      for (var fieldName in rules) {
        if (rules[fieldName] && rules[fieldName].show) {
          FormAPI._updateFieldVisibility(instance, fieldName);
        }
      }
    },

    _getErrorMessage: function(instance, fieldName, ruleName, ruleValue) {
      var messages = instance._settings.messages;
      // Check for field-specific message
      if (messages[fieldName] && messages[fieldName][ruleName]) {
        return messages[fieldName][ruleName];
      }
      
      // Check for pattern-specific message (like pattern:email)
      if (ruleName === 'pattern' && typeof ruleValue === 'string' && FormAPI.patterns[ruleValue]) {
        var patternMsgKey = 'pattern:' + ruleValue;
        if (labels.formValidation[patternMsgKey]) {
          return labels.formValidation[patternMsgKey];
        }
      }

      var defaultMsg = labels.formValidation[ruleName] || 'Invalid value';
      if (typeof ruleValue === 'number') {
        if (ruleName === 'minEntries' || ruleName === 'minCount') {
          defaultMsg = defaultMsg.replace('{min}', ruleValue);
        } else if (ruleName === 'exactCount' || ruleName === 'maxCount') {
          defaultMsg = defaultMsg.replace('{count}', ruleValue);
        } else {
          defaultMsg = defaultMsg.replace('{min}', ruleValue).replace('{max}', ruleValue);
        }
      } else if (typeof ruleValue === 'string') {
        if (ruleName === 'contains' || ruleName === 'startsWith' || ruleName === 'endsWith') {
          defaultMsg = defaultMsg.replace('{value}', ruleValue);
        } else if (ruleName === 'minDate' || ruleName === 'maxDate' || ruleName === 'minTime' || ruleName === 'maxTime' || ruleName === 'minDateTime' || ruleName === 'maxDateTime') {
          // Format date/time values for display
          var formattedValue = ruleValue;
          try {
            if (ruleName === 'minDate' || ruleName === 'maxDate') {
              // For date-only values (YYYY-MM-DD), format nicely
              if (/^\d{4}-\d{2}-\d{2}$/.test(ruleValue)) {
                var date = new Date(ruleValue + 'T00:00:00'); // Add time to avoid timezone issues
                if (!isNaN(date.getTime())) {
                  formattedValue = date.toLocaleDateString();
                }
              } else {
                var date = new Date(ruleValue);
                if (!isNaN(date.getTime())) {
                  formattedValue = date.toLocaleDateString();
                }
              }
            } else if (ruleName === 'minDateTime' || ruleName === 'maxDateTime') {
              var date = new Date(ruleValue);
              if (!isNaN(date.getTime())) {
                formattedValue = date.toLocaleString();
              }
            } else if (ruleName === 'minTime' || ruleName === 'maxTime') {
              // Time is already in HH:MM format, just use as is
              formattedValue = ruleValue;
            }
          } catch (e) {
            // Use original value if formatting fails
          }
          defaultMsg = defaultMsg.replace('{min}', formattedValue).replace('{max}', formattedValue);
        }
      }
      return defaultMsg;
    },

    validate: function(instance) {
      // Update all field values from the form before validating
      for (var fieldName in instance._data.fields) {
        var $field = instance._data.fields[fieldName];
        // Find component wrapper if it exists
        var $component = $field.closest('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
        if (!$component.length) {
          $component = $field.closest('.ui.field').find('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio').first();
        }
        instance._data.values[fieldName] = FormAPI._getFieldValue($field, $component.length ? $component : null);
      }
      
      // Clear all previous errors first (both data and visual)
      instance._data.errors = {};
      for (var fieldName in instance._data.fields) {
        FormAPI._clearError(instance, fieldName);
      }
      
      var isValid = true;
      var rules = instance._settings.rules;

      // Validate ALL fields that have rules (only visible ones)
      for (var fieldName in rules) {
        // Make sure field exists and is visible
        if (instance._data.fields[fieldName] && FormAPI._isFieldVisible(instance, fieldName)) {
          var fieldValid = FormAPI.validateField(instance, fieldName);
          if (!fieldValid) {
            isValid = false;
          }
        }
      }

      if (isValid) {
        if (typeof instance._settings.onSuccess === 'function') {
          instance._settings.onSuccess.call(instance, FormAPI.getValues(instance));
        }
        Utils.callEvent(instance._element, 'success', instance._settings.onValidate, instance);
      } else {
        if (typeof instance._settings.onError === 'function') {
          instance._settings.onError.call(instance, FormAPI.getErrors(instance));
        }
        Utils.callEvent(instance._element, 'error', instance._settings.onValidate, instance, FormAPI.getErrors(instance));
      }

      return isValid;
    },

    getValue: function(instance, fieldName) {
      return instance._data.values[fieldName] || null;
    },

    getValues: function(instance) {
      // Only return values for visible fields
      var values = {};
      for (var fieldName in instance._data.values) {
        if (FormAPI._isFieldVisible(instance, fieldName)) {
          values[fieldName] = instance._data.values[fieldName];
        }
      }
      return values;
    },

    setValue: function(instance, fieldName, value) {
      var $field = instance._data.fields[fieldName];
      if (!$field || !$field.length) return instance;

      // Find component wrapper if it exists
      var $component = $field.closest('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
      if (!$component.length) {
        $component = $field.closest('.ui.field').find('.ui.input.searchable, .ui.input.dropdown, .ui.toggle, .ui.checkbox, .ui.radio, .ui.input.datepicker, .ui.input.timepicker, .ui.input.datetimepicker').first();
      }
      
      // Handle searchable/dropdown components
      if ($component.length && ($component.hasClass('searchable') || $component.hasClass('dropdown'))) {
        var searchableApi = $component.data('searchable-api');
        var dropdownApi = $component.data('dropdown-api');
        if (searchableApi && typeof searchableApi.set === 'function') {
          searchableApi.set(value);
        } else if (dropdownApi && typeof dropdownApi.set === 'function') {
          dropdownApi.set(value);
        } else {
          var $input = $component.find('input').first();
          if ($input.length) $input.val(value);
        }
      } else if ($component.length && ($component.hasClass('datepicker') || $component.hasClass('timepicker') || $component.hasClass('datetimepicker'))) {
        // Handle date/time/datetime pickers
        var $input = $component.find('input').first();
        if ($input.length) $input.val(value);
      } else if ($component.length && $component.hasClass('toggle')) {
        // Handle toggle
        $field.prop('checked', value);
      } else if ($component.length && $component.hasClass('checkbox')) {
        // Handle checkbox component
        $field.prop('checked', value);
      } else {
        // Handle regular inputs
        var type = $field.attr('type');
        if (type === 'checkbox') {
          $field.prop('checked', value);
        } else if (type === 'radio') {
          $field.filter('[value="' + value + '"]').prop('checked', true);
        } else {
          $field.val(value);
        }
      }
      
      instance._data.values[fieldName] = FormAPI._getFieldValue($field, $component.length ? $component : null);
      if (instance._settings.validateOnChange) {
        FormAPI.validateField(instance, fieldName);
      }

      return instance;
    },

    clearErrors: function(instance) {
      for (var fieldName in instance._data.fields) {
        FormAPI._clearError(instance, fieldName);
      }
      instance._data.errors = {};
      return instance;
    },

    getErrors: function(instance) {
      return $.extend({}, instance._data.errors);
    },

    isValid: function(instance) {
      return Object.keys(instance._data.errors).length === 0;
    },

    reset: function(instance) {
      var $form = instance._element;
      $form[0].reset();
      FormAPI._setupFields(instance);
      FormAPI.clearErrors(instance);
      return instance;
    },

    submit: function(instance) {
      var $form = instance._element;
      if (!$form || !$form.length) return false;

      // Mark all fields with rules as touched so errors will show
      for (var fieldName in instance._settings.rules) {
        instance._data.touched[fieldName] = true;
      }

      // Validate entire form
      var isValid = FormAPI.validate(instance);

      if (!isValid) {
        // Scroll to first error field
        var $firstErrorField = null;
        for (var fieldName in instance._data.errors) {
          var $field = instance._data.fields[fieldName];
          if ($field && $field.length) {
            // Find the visible field wrapper (.ui.field) for proper scrolling
            var $fieldWrapper = $field.closest('.ui.field');
            $firstErrorField = $fieldWrapper.length ? $fieldWrapper : $field;
            break;
          }
        }
        if ($firstErrorField && $firstErrorField.length) {
          $('html, body').animate({
            scrollTop: $firstErrorField.offset().top - 100
          }, 300);
        }
        return false;
      }

      // Form is valid - check if we should prevent reload
      if (instance._settings.preventReload) {
        // Don't submit the form, just return true (onSuccess callback will be called)
        return true;
      }

      // Form is valid and reload is allowed - submit it
      // Temporarily remove our submit handler to avoid loop
      $form.off('submit.formapi');
      
      // Trigger native form submit
      var formElement = $form[0];
      if (formElement && typeof formElement.submit === 'function') {
        formElement.submit();
      } else {
        // Fallback: create a submit event
        var submitEvent = new Event('submit', {
          bubbles: true,
          cancelable: true
        });
        formElement.dispatchEvent(submitEvent);
      }

      // Re-attach submit handler after a brief delay
      setTimeout(function() {
        FormAPI._attachSubmitHandler(instance);
      }, 100);

      return true;
    }
  };

  $.fn.form = function(options) {
    var $original = this;
    const api = this.map(function(index, elm) {
      var el = $(elm);
      var existingApi = el.data('form-api');
      if (existingApi) {
        if (options !== undefined && options !== null && existingApi.refresh) {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return FormAPI.setup(el, options);
    });

    if (api.length === 0) return null;

    if (api.length === 1) {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      validate: function() {
        var allValid = true;
        for (var i = 0; i < api.length; i++) {
          if (!api[i].validate()) allValid = false;
        }
        return allValid;
      },
      getValues: function() {
        return api[0].getValues();
      },
      clearErrors: function() {
        for (var i = 0; i < api.length; i++) {
          api[i].clearErrors();
        }
        return this;
      },
      isValid: function() {
        for (var i = 0; i < api.length; i++) {
          if (!api[i].isValid()) return false;
        }
        return true;
      },
      submit: function() {
        var allSubmitted = true;
        for (var i = 0; i < api.length; i++) {
          if (!api[i].submit()) allSubmitted = false;
        }
        return allSubmitted;
      }
    };
  };

  /* ==========================================================================
      TAB SYSTEM
      ========================================================================== */

  var TabsAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      Utils.requireType(element, 'div', 'Tabs');
      Utils.requireClasses(element, ['ui', 'tabs'], 'Tabs');

      // Check if already initialized
      if(element.data('tabs-api'))
      {
        var instance = element.data('tabs-api');
        if(Utils.isObject(options))
          TabsAPI._init(instance, options);
        return instance;
      }

      var instance = {
        _settings:
        {},
        _data:
        {},
        _events:
        {},
        _element: element,
        elm: function()
        {
          return instance._element[0];
        },
        getIndex: function()
        {
          return TabsAPI.getIndex(instance);
        },
        setIndex: function(index)
        {
          return TabsAPI.setIndex(instance, index);
        },
        getCount: function()
        {
          return TabsAPI.getCount(instance);
        },
        getHeader: function(index)
        {
          return TabsAPI.getHeader(instance, index);
        },
        getContent: function(index)
        {
          return TabsAPI.getContent(instance, index);
        },
        getActiveTab: function()
        {
          return TabsAPI.getActiveTab(instance);
        },
        getActiveContent: function()
        {
          return TabsAPI.getActiveContent(instance);
        },
        nextTab: function()
        {
          return TabsAPI.nextTab(instance);
        },
        previousTab: function()
        {
          return TabsAPI.previousTab(instance);
        },
        hasNext: function()
        {
          return TabsAPI.hasNext(instance);
        },
        hasPrevious: function()
        {
          return TabsAPI.hasPrevious(instance);
        },
        isFirst: function()
        {
          return TabsAPI.isFirst(instance);
        },
        isLast: function()
        {
          return TabsAPI.isLast(instance);
        },
        destroy: function()
        {
          return TabsAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          TabsAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));
          return instance;
        }
      };

      // Store API on element
      element.data('tabs-api', instance);

      TabsAPI._init(instance, options);
      return instance;
    },

    _refreshElements: function(instance)
    {
      instance._data.header = instance._element.find('> .header');
      instance._data.content = instance._element.find('> .content');
      instance._data.tabs = instance._data.header.find('> .tab');
      instance._data.panels = instance._data.content.find('> .panel');
    },

    setIndex: function(instance, index)
    {
      TabsAPI._refreshElements(instance);

      if(index < 0 || index >= instance._data.tabs.length)
      {
        return instance;
      }

      var tab = instance._data.tabs.eq(index);
      var newPanel = instance._data.panels.eq(index);
      var oldPanel = instance._data.panels.filter('.active');
      var isAnimated = !instance._element.hasClass('no-animation');

      // Get old index before changing
      var oldIndex = oldPanel.length > 0 ? instance._data.panels.index(oldPanel) : -1;

      // Remove active from all tabs
      instance._data.tabs.removeClass('active');
      tab.addClass('active');

      // If animation is enabled and there's an old panel, animate out first
      if(isAnimated && oldPanel.length && !oldPanel.is(newPanel))
      {
        var content = instance._data.content;
        
        // Get old panel height (including margins) and add content padding
        var oldHeight = oldPanel.outerHeight(true);
        //get height of the content and subtract the oldHeight
        var fixedHeight = content.outerHeight(true);
        
        // Remove active to trigger exit animation (opacity/transform transition)
        oldPanel.css('display', 'block');
        oldPanel.css('visibility', 'visible');
        oldPanel.removeClass('active');

        // Wait for exit animation, then switch to new panel
        setTimeout(function()
        {
          // Hide old panel completely
          oldPanel.css('display', '');
          oldPanel.css('visibility', '');

          // Force reflow to ensure display change is applied
          newPanel[0].offsetHeight;
          
          // Get new panel height (including margins) and add content padding
          var newHeight = newPanel.outerHeight(true);

          // Animate height from old to new using requestAnimationFrame
          var startHeight = fixedHeight;
          var endHeight = (fixedHeight - oldHeight) + newHeight;
          var startTime = null;
          var duration = 200; // Animation duration in ms
          
          function animateHeight(currentTime)
          {
            if(startTime === null) startTime = currentTime;
            var elapsed = currentTime - startTime;
            var progress = Math.min(elapsed / duration, 1);
            
            // Ease-out easing function
            var easeProgress = 1 - Math.pow(1 - progress, 3);
            
            // Interpolate height
            var currentHeight = startHeight + (endHeight - startHeight) * easeProgress;
            content.css('height', currentHeight + 'px');

            if(progress < 1)
            {
              window.requestAnimationFrame(animateHeight);
            }
            else
            {
              content.css('height', '');
              content.css('overflow', '');
            }
          }
          
          // Start height animation
          if(window.requestAnimationFrame)
          {
            window.requestAnimationFrame(animateHeight);
          }

          // Add active class to trigger enter animation
          if(window.requestAnimationFrame)
          {
            window.requestAnimationFrame(function()
            {
              newPanel.addClass('active');
              Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, oldIndex, index);
            });
          }
          else
          {
            newPanel.addClass('active');
            content.css('height', '');
            content.css('overflow', '');
            Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, oldIndex, index);
          }
        }, 240); // Match transition duration from CSS 
      }
      else
      {
        // No animation - instant switch
        instance._data.panels.removeClass('active').css('display', 'none');
        newPanel.css('display', 'block').addClass('active');

        // Trigger onChange callback
        Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, oldIndex, index);
      }

      return instance;
    },

    getIndex: function(instance)
    {
      TabsAPI._refreshElements(instance);
      var activeTab = instance._data.tabs.filter('.active');
      if(activeTab.length === 0)
      {
        return -1;
      }
      return activeTab.index();
    },

    getCount: function(instance)
    {
      TabsAPI._refreshElements(instance);
      return instance._data.tabs.length;
    },

    getHeader: function(instance, index)
    {
      TabsAPI._refreshElements(instance);
      if(index < 0 || index >= instance._data.tabs.length)
      {
        return null;
      }
      return instance._data.tabs.eq(index)[0];
    },

    getContent: function(instance, index)
    {
      TabsAPI._refreshElements(instance);
      if(index < 0 || index >= instance._data.panels.length)
      {
        return null;
      }
      return instance._data.panels.eq(index)[0];
    },

    getActiveTab: function(instance)
    {
      TabsAPI._refreshElements(instance);
      var activeTab = instance._data.tabs.filter('.active');
      if(activeTab.length === 0)
      {
        return null;
      }
      return activeTab[0];
    },

    getActiveContent: function(instance)
    {
      TabsAPI._refreshElements(instance);
      var activePanel = instance._data.panels.filter('.active');
      if(activePanel.length === 0)
      {
        return null;
      }
      return activePanel[0];
    },

    nextTab: function(instance)
    {
      var currentIndex = TabsAPI.getIndex(instance);
      var count = TabsAPI.getCount(instance);

      if(currentIndex < 0)
      {
        // No active tab, go to first
        if(count > 0)
        {
          return TabsAPI.setIndex(instance, 0);
        }
        return instance;
      }

      var nextIndex = currentIndex + 1;
      if(nextIndex < count)
      {
        return TabsAPI.setIndex(instance, nextIndex);
      }

      // Already at last tab, do nothing (or wrap to first if desired)
      return instance;
    },

    previousTab: function(instance)
    {
      var currentIndex = TabsAPI.getIndex(instance);
      var count = TabsAPI.getCount(instance);

      if(currentIndex < 0)
      {
        // No active tab, go to last
        if(count > 0)
        {
          return TabsAPI.setIndex(instance, count - 1);
        }
        return instance;
      }

      var previousIndex = currentIndex - 1;
      if(previousIndex >= 0)
      {
        return TabsAPI.setIndex(instance, previousIndex);
      }

      // Already at first tab, do nothing (or wrap to last if desired)
      return instance;
    },

    hasNext: function(instance)
    {
      var currentIndex = TabsAPI.getIndex(instance);
      var count = TabsAPI.getCount(instance);
      return currentIndex >= 0 && currentIndex < count - 1;
    },

    hasPrevious: function(instance)
    {
      var currentIndex = TabsAPI.getIndex(instance);
      return currentIndex > 0;
    },

    isFirst: function(instance)
    {
      var currentIndex = TabsAPI.getIndex(instance);
      return currentIndex === 0;
    },

    isLast: function(instance)
    {
      var currentIndex = TabsAPI.getIndex(instance);
      var count = TabsAPI.getCount(instance);
      return currentIndex >= 0 && currentIndex === count - 1;
    },

    // Legacy method names for backward compatibility
    getTabHeader: function(instance, index)
    {
      return TabsAPI.getHeader(instance, index);
    },

    getTabContent: function(instance, index)
    {
      return TabsAPI.getContent(instance, index);
    },

    destroy: function(instance)
    {
      instance._element.removeData('tabs-api');
      return instance;
    },

    _init: function(instance, options)
    {
      options = options ||
      {};
      instance._settings = {
        initialIndex: options.initialIndex !== undefined ? options.initialIndex : (instance._settings.initialIndex !== undefined ? instance._settings.initialIndex : defaults.tabs.initialIndex),
        animated: options.animated !== undefined ? options.animated : (instance._settings.animated !== undefined ? instance._settings.animated : !instance._element.hasClass('no-animation')),
        onChange: options.onChange !== undefined ? options.onChange : instance._settings.onChange
      };

      TabsAPI._refreshElements(instance);

      if(instance._data.header.length === 0 || instance._data.content.length === 0)
      {
        return;
      }

      // Update animated class if needed
      if(!instance._settings.animated)
      {
        instance._element.addClass('no-animation');
      }
      else
      {
        instance._element.removeClass('no-animation');
      }

      // Set initial index if specified
      if(instance._settings.initialIndex >= 0 && instance._settings.initialIndex < instance._data.tabs.length)
      {
        TabsAPI.setIndex(instance, instance._settings.initialIndex);
      }
    }
  };

  $(document).on('click', '.ui.tabs > .header > .tab', function(e)
  {
    e.preventDefault();
    var tab = $(this);
    var tabs = tab.closest('.ui.tabs');
    var tabIndex = tab.index();

    var instance = tabs.data('tabs-api');

    // Initialize if not already initialized
    if(!instance)
    {
      instance = TabsAPI.setup(tabs[0]);
    }

    if(instance)
    {
      TabsAPI.setIndex(instance, tabIndex);
    }
  });

  $.fn.tabs = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('tabs-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return TabsAPI.setup(elm, options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      getIndex: function()
      {
        return TabsAPI.getIndex(api[0]);
      },
      setIndex: function(index)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          TabsAPI.setIndex(item, index);
        }
        return this;
      },
      getCount: function()
      {
        return TabsAPI.getCount(api[0]);
      },
      getHeader: function(index)
      {
        return TabsAPI.getHeader(api[0], index);
      },
      getContent: function(index)
      {
        return TabsAPI.getContent(api[0], index);
      },
      getActiveTab: function()
      {
        return TabsAPI.getActiveTab(api[0]);
      },
      getActiveContent: function()
      {
        return absAPI.getActiveContent(api[0]);
      },
      nextTab: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          TabsAPI.nextTab(item);
        }
        return this;
      },
      previousTab: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          TabsAPI.previousTab(item);
        }
        return this;
      },
      hasNext: function()
      {
        return TabsAPI.hasNext(api[0]);
      },
      hasPrevious: function()
      {
        return TabsAPI.hasPrevious(api[0]);
      },
      isFirst: function()
      {
        return TabsAPI.isFirst(api[0]);
      },
      isLast: function()
      {
        return TabsAPI.isLast(api[0]);
      },
      toggle: function(index)
      {
        if(arguments.length === 0)
        {
          // Toggle current active tab
          for (var i = 0; i < api.length; i++)
          {
            var item = api[i];
            var currentIndex = TabsAPI.getIndex(item);
            var count = TabsAPI.getCount(item);
            if(currentIndex >= 0 && count > 0)
            {
              var nextIndex = (currentIndex + 1) % count;
              TabsAPI.setIndex(item, nextIndex);
            }
          }
        }
        else
        {
          // Toggle specific tab
          api.forEach(function(item)
          {
            var currentIndex = TabsAPI.getIndex(item);
            if(currentIndex === index)
            {
              // Close if currently active (set to -1 or next available)
              var count = TabsAPI.getCount(item);
              if(count > 1)
              {
                var nextIndex = (index + 1) % count;
                TabsAPI.setIndex(item, nextIndex);
              }
              else
              {
                // If only one tab, just keep it active
                TabsAPI.setIndex(item, index);
              }
            }
            else
            {
              // Open the specified tab
              TabsAPI.setIndex(item, index);
            }
          });
        }
        return this;
      },
      elm: function()
      {
        return api[0].elm();
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      },
      // Legacy method names for backward compatibility
      getTabHeader: function(index)
      {
        return this.getHeader(index);
      },
      getTabContent: function(index)
      {
        return this.getContent(index);
      }
    };
  };

  /* ==========================================================================
      RANGE COMPONENT
      ========================================================================== */

  // Helper function to calculate thumb position and update tooltip
  function updateRangeTooltipPosition(range)
  {
    var tooltipAPI = range.data('tooltip-api');
    if(!tooltipAPI || !tooltipAPI._data.tooltip)
    {
      return;
    }

    var value = range.val();
    var min = parseFloat(range.attr('min')) || 0;
    var max = parseFloat(range.attr('max')) || 100;

    // Calculate thumb position
    var rangeWidth = range.outerWidth();
    var thumbWidth = 20; // Match CSS thumb width
    var percentage = ((value - min) / (max - min)) * 100;

    // Calculate thumb center position
    // Account for thumb width and track padding
    var trackWidth = rangeWidth - 16;
    var thumbPosition = (percentage / 100) * trackWidth;

    // Position tooltip above the thumb center
    var rangeOffset = range.offset();
    var rangeLeft = rangeOffset.left + 8;
    var thumbCenterX = rangeLeft + thumbPosition;

    // Manually position the tooltip above the thumb
    // Use double requestAnimationFrame to ensure this happens after the API's positioning
    if(tooltipAPI && tooltipAPI._data.tooltip)
      {
        tooltipAPI._data.tooltip.css(
        {
          left: thumbCenterX + 'px',
          top: (rangeOffset.top - 8) + 'px',
          transform: 'translate(-50%, -100%) translateY(-8px)'
        });
      }
  }

  // Initialize tooltip for range sliders on mousedown/touchstart
  $(document).on('mousedown touchstart', '.ui.input > input[type="range"], .ui.field > input[type="range"], .ui.field > .input > input[type="range"], .ui.form .Field > input[type="range"], .ui.form .input > input[type="range"]', function(e)
  {
    var range = $(this);
    
    // Initialize tooltip if it doesn't exist
    var tooltipAPI = range.data('tooltip-api');
    if(!tooltipAPI)
    {
      var value = range.val();
      tooltipAPI = range.tooltip({
        text: value,
        position: 'top',
        hoverDelay: 0,
        enabled: true,
        distance: 8,
        onShow: function(instance)
        {
          // Position tooltip above thumb after API positions it
          updateRangeTooltipPosition(range);
        }
      });
      
      // Mark this as a range tooltip BEFORE showing to prevent API positioning
      tooltipAPI._data.isRangeTooltip = true;
      
      // Disable mousemove handler for range tooltips to prevent repositioning
      range.off('mousemove.tooltip');
    }

    // Update tooltip text
    var value = range.val();
    tooltipAPI.text(value);
    tooltipAPI.show();
  });

  // Update tooltip on input (while dragging)
  $(document).on('input', '.ui.input > input[type="range"], .ui.field > input[type="range"], .ui.field > .input > input[type="range"], .ui.form .Field > input[type="range"], .ui.form .input > input[type="range"]', function()
  {
    var range = $(this);
    var tooltipAPI = range.data('tooltip-api');
    
    if(tooltipAPI)
    {
      var value = range.val();
      tooltipAPI.text(value);
      
      // Show tooltip if it's not already shown (in case user clicked on track directly)
      if(!tooltipAPI._data.visible)
      {
        tooltipAPI.show();
      }
      
      // Update position
      updateRangeTooltipPosition(range);
    }

    // Trigger custom event for other listeners
    range.trigger('range:change', [range.val()]);
  });

  // Hide tooltip on mouseup/touchend
  $(document).on('mouseup touchend', 'body', function(e)
  {
    $('.ui.input > input[type="range"], .ui.field > input[type="range"], .ui.field > .input > input[type="range"], .ui.form .Field > input[type="range"], .ui.form .input > input[type="range"]').each(function()
    {
      var range = $(this);
      var tooltipAPI = range.data('tooltip-api');
      if(tooltipAPI)
      {
        tooltipAPI.hide();
      }
    });
  });

  // Clean up tooltip on change (when user releases)
  $(document).on('change', '.ui.input > input[type="range"], .ui.field > input[type="range"], .ui.field > .input > input[type="range"], .ui.form .Field > input[type="range"], .ui.form .input > input[type="range"]', function()
  {
    var range = $(this);
    var tooltipAPI = range.data('tooltip-api');
    
    if(tooltipAPI)
    {
      // Small delay before hiding to ensure smooth transition
      setTimeout(function()
      {
        if(tooltipAPI && !tooltipAPI._data.visible)
        {
          tooltipAPI.destroy();
        }
      }, 200);
    }
  });

  /* ==========================================================================
      ACCORDION API
      ========================================================================== */

  var AccordionAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      Utils.requireType(element, 'div', 'Accordion');
      Utils.requireClasses(element, ['ui', 'accordion', 'card'], 'Accordion');

      // Check if already initialized
      if(element.data('accordion-api'))
      {
        var instance = element.data('accordion-api');
        if(Utils.isObject(options))
          AccordionAPI._init(instance, options);
        return instance;
      }

      var instance = {
        _settings:
        {},
        _data:
        {},
        _events:
        {},
        _element: element,
        elm: function()
        {
          return instance._element[0];
        },
        open: function()
        {
          return AccordionAPI.open(instance);
        },
        close: function()
        {
          return AccordionAPI.close(instance);
        },
        toggle: function()
        {
          return AccordionAPI.toggle(instance);
        },
        isOpen: function()
        {
          return AccordionAPI.isOpen(instance);
        },
        refresh: function(newOptions)
        {
          AccordionAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));
          return instance;
        }
      };

      // Store API on element
      element.data('accordion-api', instance);

      AccordionAPI._init(instance, options);
      return instance;
    },

    _refreshElements: function(instance)
    {
      instance._data.header = instance._element.find('> .header');
      instance._data.content = instance._element.find('> .content');
    },

    open: function(instance)
    {
      AccordionAPI._refreshElements(instance);

      if(instance._element.hasClass('open') || instance._element.hasClass('active'))
      {
        return instance;
      }

      var isAnimated = !instance._element.hasClass('no-animation');

      if(isAnimated)
      {
        // Temporarily show content to measure actual height
        // Measure content height without padding-top
        instance._data.content.css(
        {
          'height': 'auto',
          'padding-top': '0',
          'visibility': 'hidden',
          'position': 'absolute'
        });

        // Get the content height without padding
        //var contentHeight = instance._data.content[0].scrollHeight + 5;
        //get height with the padding above it
        var contentHeight = instance._data.content[0].scrollHeight + Utils.cssToPixels(null, instance._data.content[0], '--space-md', 15);

        // Reset to initial state - clear inline styles but don't set padding-top
        // Let CSS handle padding-top transition naturally
        instance._data.content.css(
        {
          'height': '0',
          'visibility': '',
          'padding-top': '',
          'position': ''
        });

        // Force reflow
        instance._data.content[0].offsetHeight;

        if(window.requestAnimationFrame)
        {
          window.requestAnimationFrame(function()
          {
            instance._data.content.css('height', contentHeight + 'px');
            instance._element.addClass('open active');

            setTimeout(function()
            {
              if(instance._element.hasClass('open') || instance._element.hasClass('active'))
              {
                instance._data.content.css('height', '');
              }
            }, 200);

            Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
            Utils.callEvent(instance._element, 'toggle', instance._settings.onToggle, instance, true);
          });
        }
        else
        {
          setTimeout(function()
          {
            instance._data.content.css('height', contentHeight + 'px');
            // Ensure padding-top is not set inline so CSS can apply it
            instance._data.content.css('padding-top', '');
            instance._element.addClass('open active');
            setTimeout(function()
            {
              if(instance._element.hasClass('open') || instance._element.hasClass('active'))
              {
                instance._data.content.css('height', '');
              }

              // Trigger callbacks
              Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
              Utils.callEvent(instance._element, 'toggle', instance._settings.onToggle, instance, true);
            }, 200);
          }, 10);
        }
      }
      else
      {
        // No animation - instant
        instance._element.addClass('open active');

        // Trigger callbacks
        Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
        Utils.callEvent(instance._element, 'toggle', instance._settings.onToggle, instance, true);
      }

      return instance;
    },

    close: function(instance)
    {
      AccordionAPI._refreshElements(instance);

      if(!instance._element.hasClass('open') && !instance._element.hasClass('active'))
      {
        return instance;
      }

      var isAnimated = !instance._element.hasClass('no-animation');

      if(isAnimated)
      {
        // Get current height before closing (includes padding-top from CSS)
        var currentHeight = instance._data.content[0].scrollHeight;

        // Set explicit height for smooth closing animation
        // CSS will handle padding-top transition
        instance._data.content.css('height', currentHeight + 'px');

        // Force reflow
        instance._data.content[0].offsetHeight;

        // Remove class and animate to 0
        // CSS will transition padding-top from spacing(md) to 0
        instance._element.removeClass('open active');
        instance._data.content.css('visibility', 'visible');

        if(window.requestAnimationFrame)
        {
          window.requestAnimationFrame(function()
          {
            instance._data.content.css('height', '0');
            instance._data.content.animate({ opacity: 0 }, 150);

            // Trigger callbacks after animation starts
            Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);
            Utils.callEvent(instance._element, 'toggle', instance._settings.onToggle, instance, false);

            // After animation completes, clean up
            setTimeout(function()
            {
              if(!instance._element.hasClass('open') && !instance._element.hasClass('active'))
              {
                instance._data.content.css('height', '');
                instance._data.content.css('visibility', '');
                instance._data.content.css('opacity', '');
              }
            }, 200);
          });
        }
        else
        {
          setTimeout(function()
          {
            instance._data.content.css('height', '0');
            instance._data.content.animate({ opacity: 0 }, 150);

            // Trigger callbacks
            Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);
            Utils.callEvent(instance._element, 'toggle', instance._settings.onToggle, instance, false);

            setTimeout(function()
            {
              if(!instance._element.hasClass('open') && !instance._element.hasClass('active'))
              {
                instance._data.content.css('height', '');
                instance._data.content.css('visibility', '');
                instance._data.content.css('opacity', '');
              }
            }, 200);
          }, 10);
        }
      }
      else
      {
        // No animation - instant
        instance._element.removeClass('open active');

        // Trigger callbacks
        Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);
        Utils.callEvent(instance._element, 'toggle', instance._settings.onToggle, instance, false);
      }

      return instance;
    },

    toggle: function(instance)
    {
      if(AccordionAPI.isOpen(instance))
      {
        AccordionAPI.close(instance);
      }
      else
      {
        AccordionAPI.open(instance);
      }
      return instance;
    },

    isOpen: function(instance)
    {
      return instance._element.hasClass('active');
    },

    _init: function(instance, options)
    {
      options = options ||
      {};
      instance._settings = {
        initialOpen: options.initialOpen !== undefined ? options.initialOpen : (instance._settings.initialOpen !== undefined ? instance._settings.initialOpen : defaults.accordion.initialOpen),
        animated: options.animated !== undefined ? options.animated : (instance._settings.animated !== undefined ? instance._settings.animated : !instance._element.hasClass('no-animation')),
        onOpen: options.onOpen !== undefined ? options.onOpen : instance._settings.onOpen,
        onClose: options.onClose !== undefined ? options.onClose : instance._settings.onClose,
        onToggle: options.onToggle !== undefined ? options.onToggle : instance._settings.onToggle
      };

      AccordionAPI._refreshElements(instance);

      if(instance._data.header.length === 0 || instance._data.content.length === 0)
      {
        return;
      }

      // Update animated class if needed
      if(!instance._settings.animated)
      {
        instance._element.addClass('no-animation');
      }
      else
      {
        instance._element.removeClass('no-animation');
      }

      // Set initial state if specified
      if(instance._settings.initialOpen)
      {
        AccordionAPI.open(instance);
      }
    }
  };

  $(document).on('click', '.ui.accordion.card > .header', function(e)
  {
    e.preventDefault();
    e.stopPropagation();
    var header = $(this);
    var accordion = header.closest('.ui.accordion.card');

    if(!accordion.length)
    {
      return;
    }

    // Check if accordion is inside an accordion-group
    var group = accordion.closest('.ui.accordion-group');
    var isInGroup = group.length > 0;
    var wasOpen = accordion.hasClass('open') || accordion.hasClass('active');

    // If in a group and opening (not closing), close all siblings first
    if(isInGroup && !wasOpen)
    {
      group.find('> .ui.accordion.card').each(function()
      {
        var sibling = $(this);
        if(!sibling.is(accordion))
        {
          var siblingInstance = sibling.data('accordion-api');
          if(siblingInstance && siblingInstance.isOpen())
          {
            siblingInstance.close();
          }
          else if(sibling.hasClass('open') || sibling.hasClass('active'))
          {
            sibling.removeClass('open active');
          }
        }
      });
    }

    var instance = accordion.data('accordion-api');
    if(!instance)
    {
      instance = AccordionAPI.setup(accordion[0]);
    }

    if(instance)
    {
      AccordionAPI.toggle(instance);
    }
    else
    {
      if(accordion.hasClass('open') || accordion.hasClass('active'))
      {
        accordion.removeClass('open active');
      }
      else
      {
        accordion.addClass('open active');
      }
    }
  });

  $.fn.accordion = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('accordion-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return AccordionAPI.setup(elm, options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      toggle: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.toggle();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  /* ==========================================================================
    SIDEBAR API
    ========================================================================== */

  var SidebarAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      Utils.requireType(element, 'div', 'Sidebar');
      Utils.requireClasses(element, ['ui', 'sidebar'], 'Sidebar');

      if(element.data('sidebar-api'))
      {
        var instance = element.data('sidebar-api');
        if(Utils.isObject(options))
          SidebarAPI._init(instance, options);
        return instance;
      }

      // Create instance object
      var instance = {
        _settings:
        {},
        _element: element,
        _backdrop: null,
        _wasManualOpen: false,
        _autoReopen: false,
        _init: SidebarAPI._init,
        open: function()
        {
          return SidebarAPI._open(instance);
        },
        close: function()
        {
          return SidebarAPI._close(instance);
        },
        toggle: function()
        {
          return SidebarAPI._toggle(instance);
        },
        isOpen: function()
        {
          return element.hasClass('active');
        },
        elm: function()
        {
          return element[0];
        },
        destroy: function()
        {
          return SidebarAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          SidebarAPI._init(instance, $.extend(
          {}, instance._settings, newOptions ||
          {}));
          return instance;
        }
      };

      element.data('sidebar-api', instance);
      SidebarAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options ||
      {};
      var element = instance._element;


      instance._settings = {
        side: options.side !== undefined ? options.side : (instance._settings.side !== undefined ? instance._settings.side : (element.hasClass('right') ? 'right' : defaults.sidebar.side)),
        target: options.target !== undefined ? options.target : (instance._settings.target !== undefined ? instance._settings.target : defaults.sidebar.target),
        fixed: options.fixed !== undefined ? options.fixed : (instance._settings.fixed !== undefined ? instance._settings.fixed : element.hasClass('fixed')),
        minWindowWidth: options.minWindowWidth !== undefined ? options.minWindowWidth : (instance._settings.minWindowWidth !== undefined ? instance._settings.minWindowWidth : defaults.sidebar.minWindowWidth),
        backdrop: options.backdrop !== undefined ? options.backdrop : (instance._settings.backdrop !== undefined ? instance._settings.backdrop : defaults.sidebar.backdrop),
        onOpen: options.onOpen !== undefined ? options.onOpen : instance._settings.onOpen,
        onClose: options.onClose !== undefined ? options.onClose : instance._settings.onClose
      };

      // Handle target-based positioning
      var targetElement = null;
      if(instance._settings.target && instance._settings.target !== 'body')
      {
        targetElement = Utils.toElement(instance._settings.target);
        if(targetElement && targetElement.length > 0)
        {
          // Ensure target has position relative
          var position = targetElement.css('position');
          if(position === 'static' || !position)
          {
            targetElement.css('position', 'relative');
          }
          
          // Change sidebar to absolute positioning
          element.css('position', 'absolute');
          element.css('z-index', '10');
          
          // Move sidebar inside target if not already there
          if(!element.parent().is(targetElement))
          {
            targetElement.append(element);
          }
          
          // Store target element for later use
          instance._targetElement = targetElement;
        }
      }
      else
      {
        // Default: fixed positioning
        element.css('position', '');
        element.css('z-index', '');
        instance._targetElement = null;
      }

      // Update fixed class
      if(instance._settings.fixed)
      {
        element.addClass('fixed');
      }
      else
      {
        element.removeClass('fixed');
      }

      if(instance._settings.side)
        element.removeClass('left right').addClass(instance._settings.side);

      SidebarAPI.refreshAllSidebars();
    },

    _open: function(instance)
    {
      var element = instance._element;

      if(element.hasClass('active'))
      {
        return instance;
      }

      instance._wasManualOpen = true;
      element.addClass('active');
      SidebarAPI.refreshAllSidebars();

      // Determine if sidebar is relative to a target (not body)
      var isRelativeToTarget = instance._targetElement && instance._targetElement.length > 0;
      
      if(element.hasClass('fixed') && (instance._targetElement == null || $(instance._targetElement).is('body')))
      {
        // Fixed sidebar: only show backdrop if screen is too narrow
        var screenWidth = window.innerWidth || document.documentElement.clientWidth;
        if(screenWidth < instance._settings.minWindowWidth && !instance._backdrop)
        {
          instance._backdrop = BackdropManager.show(
          {
            id: (element.attr('id') || 'sidebar') + '-backdrop',
            backdrop: instance._settings.backdrop || 'dimmer',
            priority: 'sidebar',
            fullscreen: !isRelativeToTarget,
            target: isRelativeToTarget ? instance._targetElement : null,
            closeOnClick: true,
            onClickToClose: function()
            {
              SidebarAPI._close(instance);
            }
          });
          
          // Set sidebar z-index to backdrop z-index + 1 (for any backdrop type)
          if(instance._backdrop && instance._backdrop.zIndex !== undefined)
          {
            element.css('z-index', instance._backdrop.zIndex + 1);
          }
        }
      }
      else if(instance._settings.backdrop)
      {
        instance._backdrop = BackdropManager.show(
        {
          id: (element.attr('id') || 'sidebar') + '-backdrop',
          backdrop: instance._settings.backdrop,
          priority: 'sidebar',
          fullscreen: !isRelativeToTarget,
          target: isRelativeToTarget ? instance._targetElement : null,
          closeOnClick: true,
          onClickToClose: function()
          {
            SidebarAPI._close(instance);
          }
        });
        
        // Set sidebar z-index to backdrop z-index + 1 (for any backdrop type)
        if(instance._backdrop && instance._backdrop.zIndex !== undefined)
        {
          element.css('z-index', instance._backdrop.zIndex + 1);
        }
      }

      element[0].offsetHeight;
      Utils.callEvent(instance._element, 'open', instance._settings.onOpen, instance);
      return instance;
    },

    _close: function(instance)
    {
      var element = instance._element;

      if(!element.hasClass('active'))
      {
        return instance;
      }

      element.removeClass('active');

      if(instance._backdrop)
      {
        BackdropManager.hide(instance._backdrop);
        instance._backdrop = null;
      }

      SidebarAPI.refreshAllSidebars();

      // Trigger onClose callback
      Utils.callEvent(instance._element, 'close', instance._settings.onClose, instance);

      return instance;
    },

    destroy: function(instance)
    {
      SidebarAPI._close(instance);
      instance._element.removeData('sidebar-api');
      return instance;
    },

    _toggle: function(instance)
    {
      var element = instance._element;
      if(element.hasClass('active'))
        SidebarAPI._close(instance);
      else
        SidebarAPI._open(instance);
      return instance;
    },

    refreshAllSidebars: function()
    {
      var targetsMap = new Map();
      var screenWidth = window.innerWidth || document.documentElement.clientWidth;

      $('.ui.sidebar').each(function()
      {
        var sb = $(this);
        var sbInstance = sb.data('sidebar-api');

        if(!sbInstance || !sbInstance._settings)
          return;

        var isFixed = sbInstance._settings.fixed === true || sb.hasClass('fixed');
        var isactive = sb.hasClass('active');
        var shouldTakeSpace = false;
        
        if(isFixed)
        {
          if(screenWidth >= sbInstance._settings.minWindowWidth)
          {
            shouldTakeSpace = isactive || sbInstance._autoReopen;
            if(sbInstance._autoReopen)
            {
              sbInstance._autoReopen = false;
              sbInstance.open();
              sbInstance._wasManualOpen = false;
            }
          }
          else if(isactive && !sbInstance._wasManualOpen)
          {
            sbInstance.close();
            sbInstance._autoReopen = true;
          }
        }

        var sbTarget = Utils.toElement(sbInstance._settings.target) || $('body');
        if(!sbTarget || !sbTarget.length)
          sbTarget = $('body');

        var targetEl = sbTarget[0];


        if(!targetsMap.has(targetEl))
        {
          targetsMap.set(targetEl, {
            target: targetEl,
            left: 0,
            right: 0
          });
        }

        var current = targetsMap.get(targetEl);

        var sbWidth = shouldTakeSpace ? (sb.outerWidth() || sb.width() || 300) : 0;
        var sbSide = sbInstance._settings.side || 'left';

        if(sbSide === 'left' && sbWidth > current.left)
        {
          current.left = sbWidth;
        }
        else if(sbSide === 'right' && sbWidth > current.right)
        {
          current.right = sbWidth;
        }
      });


      // Apply padding to each target
      for(var [target, value] of targetsMap)
      {
        var t = $(target);
        if(value.left > 0)
        {
          t.css('padding-left', value.left + 'px');
        }
        else
        {
          t.css('padding-left', '');
        }
        if(value.right > 0)
        {
          t.css('padding-right', value.right + 'px');
        }
        else
        {
          t.css('padding-right', '');
        }
      }
    }
  };

  $(window).on('resize', function()
  {
    SidebarAPI.refreshAllSidebars();
  });

  $.fn.sidebar = function(options)
  {
    var $original = this;
    const api = this.map(function(index, elm)
    {
      var el = $(elm);
      var existingApi = el.data('sidebar-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        return existingApi;
      }

      return SidebarAPI.setup(elm, options);
    });

    if(api.length === 0)
      return null;

    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      instances: api,
      jquery: function() { return $original; },
      open: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.open();
        }
        return this;
      },
      close: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.close();
        }
        return this;
      },
      toggle: function()
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.toggle();
        }
        return this;
      },
      isOpen: function()
      {
        return api[0].isOpen();
      },
      elm: function()
      {
        return api[0].elm();
      },
      refresh: function(newOptions)
      {
        for (var i = 0; i < api.length; i++)
        {
          var item = api[i];
          item.refresh(newOptions);
        }
        return this;
      }
    };
  };

  /* ==========================================================================
      CAROUSEL API
      ========================================================================== */

  var CarouselAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      Utils.requireType(element, 'div', 'Carousel');
      Utils.requireClasses(element, ['ui', 'carousel'], 'Carousel');

      if(element.data('carousel-api'))
      {
        var instance = element.data('carousel-api');
        if(Utils.isObject(options))
          CarouselAPI._init(instance, options);
        return instance;
      }

      var instance = {
        _settings: {},
        _data: {
          container: null,
          slides: [],
          arrows: { prev: null, next: null },
          indicators: [],
          currentIndex: 0,
          previousIndex: -1,
          autoPlayTimer: null
        },
        _element: element,
        _init: CarouselAPI._init,
        next: function()
        {
          return CarouselAPI.next(instance);
        },
        prev: function()
        {
          return CarouselAPI.prev(instance);
        },
        goTo: function(index)
        {
          return CarouselAPI.goTo(instance, index);
        },
        getCurrentIndex: function()
        {
          return instance._data.currentIndex;
        },
        onChange: function(callback)
        {
          instance._settings.onChange = callback;
          return instance;
        },
        elm: function()
        {
          return instance._element[0];
        },
        destroy: function()
        {
          return CarouselAPI.destroy(instance);
        },
        refresh: function(newOptions)
        {
          CarouselAPI._init(instance, $.extend({}, instance._settings, newOptions || {}));
          return instance;
        }
      };

      element.data('carousel-api', instance);
      CarouselAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options || {};
      var element = instance._element;

      // Check for direction class first, then use setting
      var hasVerticalClass = element.hasClass('vertical');
      var direction = null;
      if(hasVerticalClass)
      {
        direction = 'vertical';
      }
      else if(options.direction !== undefined)
      {
        direction = options.direction;
      }
      else if(instance._settings.direction !== undefined)
      {
        direction = instance._settings.direction;
      }
      else
      {
        direction = defaults.carousel.direction;
      }

      // Check for indicators position classes first
      var indicatorsPosition = null;
      var indicatorsEl = element.find('.indicators');
      if(indicatorsEl.length > 0)
      {
        if(indicatorsEl.hasClass('top')) indicatorsPosition = 'top';
        else if(indicatorsEl.hasClass('bottom')) indicatorsPosition = 'bottom';
        else if(indicatorsEl.hasClass('left')) indicatorsPosition = 'left';
        else if(indicatorsEl.hasClass('right')) indicatorsPosition = 'right';
      }
      
      if(!indicatorsPosition)
      {
        if(options.indicatorsPosition !== undefined)
        {
          indicatorsPosition = options.indicatorsPosition;
        }
        else if(instance._settings.indicatorsPosition !== undefined)
        {
          indicatorsPosition = instance._settings.indicatorsPosition;
        }
        else
        {
          indicatorsPosition = defaults.carousel.indicatorsPosition;
        }
      }

      instance._settings = {
        initialIndex: options.initialIndex !== undefined ? options.initialIndex : (instance._settings.initialIndex !== undefined ? instance._settings.initialIndex : defaults.carousel.initialIndex),
        autoPlay: options.autoPlay !== undefined ? options.autoPlay : (instance._settings.autoPlay !== undefined ? instance._settings.autoPlay : defaults.carousel.autoPlay),
        autoPlayInterval: options.autoPlayInterval !== undefined ? options.autoPlayInterval : (instance._settings.autoPlayInterval !== undefined ? instance._settings.autoPlayInterval : defaults.carousel.autoPlayInterval),
        loop: options.loop !== undefined ? options.loop : (instance._settings.loop !== undefined ? instance._settings.loop : defaults.carousel.loop),
        showArrows: options.showArrows !== undefined ? options.showArrows : (instance._settings.showArrows !== undefined ? instance._settings.showArrows : defaults.carousel.showArrows),
        showIndicators: options.showIndicators !== undefined ? options.showIndicators : (instance._settings.showIndicators !== undefined ? instance._settings.showIndicators : defaults.carousel.showIndicators),
        transitionDuration: options.transitionDuration !== undefined ? options.transitionDuration : (instance._settings.transitionDuration !== undefined ? instance._settings.transitionDuration : defaults.carousel.transitionDuration),
        direction: direction,
        indicatorsPosition: indicatorsPosition,
        onChange: options.onChange !== undefined ? options.onChange : (instance._settings.onChange !== undefined ? instance._settings.onChange : defaults.carousel.onChange)
      };

      CarouselAPI._build(instance);
    },

    _build: function(instance)
    {
      var element = instance._element;
      var className = 'carousel-' + Math.random().toString(36).substr(2, 9);

      // Find or create container
      var container = element.find('.container');
      if(container.length === 0)
      {
        container = $('<div>', { class: 'container' });
        element.append(container);
      }
      instance._data.container = container;

      // Get slides
      var slides = container.find('.slide');
      if(slides.length === 0)
      {
        // If no slides found, treat direct children as slides
        slides = element.children().not('.arrow').not('.indicators');
        slides.each(function()
        {
          var slide = $(this);
          if(!slide.hasClass('slide'))
          {
            slide.addClass('slide').detach();
            container.append(slide);
          }
        });
        slides = container.find('.slide');
      }
      instance._data.slides = slides;

      if(slides.length === 0)
      {
        return;
      }

      // Set transition duration
      container.css('transition', 'transform ' + instance._settings.transitionDuration + 'ms ease');

      // Apply direction class
      if(instance._settings.direction === 'vertical')
      {
        element.addClass('vertical');
        
        // Calculate and set container height for vertical carousel
        // Use requestAnimationFrame to ensure element is rendered
        if(window.requestAnimationFrame)
        {
          window.requestAnimationFrame(function()
          {
            CarouselAPI._setVerticalHeight(instance);
          });
        }
        else
        {
          setTimeout(function()
          {
            CarouselAPI._setVerticalHeight(instance);
          }, 0);
        }
      }
      else
      {
        element.removeClass('vertical');
        container.css('height', '');
      }

      // Build arrows (always rebuild to ensure correct classes based on current direction)
      if(instance._settings.showArrows)
      {
        CarouselAPI._buildArrows(instance, className);
      }
      else
      {
        element.find('.arrow').remove();
        instance._data.arrows.prev = null;
        instance._data.arrows.next = null;
      }

      // Build indicators
      if(instance._settings.showIndicators)
      {
        CarouselAPI._buildIndicators(instance, className);
      }
      else
      {
        element.find('.indicators').remove();
      }

      // Set initial index
      instance._data.currentIndex = Math.max(0, Math.min(instance._settings.initialIndex, slides.length - 1));
      instance._data.previousIndex = -1; // Reset to prevent onChange on initial load
      
      // Update position (only if not vertical, as vertical will update after height is set)
      if(instance._settings.direction !== 'vertical')
      {
        CarouselAPI._update(instance);
      }

      // Start auto-play if enabled
      if(instance._settings.autoPlay)
      {
        CarouselAPI._startAutoPlay(instance);
      }
    },

    _setVerticalHeight: function(instance)
    {
      var element = instance._element;
      var container = instance._data.container;
      var slides = instance._data.slides;
      
      // Get carousel height from CSS or computed style
      var carouselHeight = element.height();
      
      // If no explicit height, try to get from computed style
      if(carouselHeight === 0 || !carouselHeight)
      {
        var computedHeight = window.getComputedStyle(element[0]).height;
        carouselHeight = parseInt(computedHeight);
      }
      
      // If still no height, use first slide height or default
      if(!carouselHeight || carouselHeight === 0)
      {
        if(slides.length > 0)
        {
          // Get first slide height
          var firstSlide = slides.eq(0);
          carouselHeight = firstSlide.outerHeight(true);
        }
        
        // Fallback to default
        if(!carouselHeight || carouselHeight === 0)
        {
          carouselHeight = 400;
        }
      }
      
      // Set container height to match carousel height
      container.css('height', carouselHeight + 'px');
      
      // Force reflow
      container[0].offsetHeight;
      
      // Update position
      CarouselAPI._update(instance);
    },

    _buildArrows: function(instance, className)
    {
      var element = instance._element;
      var arrows = instance._data.arrows;
      var isVertical = instance._settings.direction === 'vertical';

      // Remove existing arrows and clear references
      element.find('.arrow').remove();
      arrows.prev = null;
      arrows.next = null;

      // Determine arrow classes and icons based on direction
      var prevClass = isVertical ? 'arrow up' : 'arrow left';
      var nextClass = isVertical ? 'arrow down' : 'arrow right';
      var prevIcon = isVertical ? '<i class="fas fa-chevron-up"></i>' : '<i class="fas fa-chevron-left"></i>';
      var nextIcon = isVertical ? '<i class="fas fa-chevron-down"></i>' : '<i class="fas fa-chevron-right"></i>';
      var prevLabel = isVertical ? 'Previous slide (up)' : 'Previous slide (left)';
      var nextLabel = isVertical ? 'Next slide (down)' : 'Next slide (right)';

      // Create prev arrow
      arrows.prev = $('<button>', {
        class: prevClass,
        type: 'button',
        'aria-label': prevLabel
      }).html(prevIcon);
      arrows.prev.on('click.' + className, function(e)
      {
        e.preventDefault();
        CarouselAPI.prev(instance);
      });
      element.append(arrows.prev);

      // Create next arrow
      arrows.next = $('<button>', {
        class: nextClass,
        type: 'button',
        'aria-label': nextLabel
      }).html(nextIcon);
      arrows.next.on('click.' + className, function(e)
      {
        e.preventDefault();
        CarouselAPI.next(instance);
      });
      element.append(arrows.next);
    },

    _buildIndicators: function(instance, className)
    {
      var element = instance._element;
      var slides = instance._data.slides;
      var indicators = instance._data.indicators;

      // Remove existing indicators
      element.find('.indicators').remove();

      if(slides.length <= 1)
      {
        return;
      }

      var indicatorsContainer = $('<div>', { class: 'indicators' });
      indicators.length = 0;

      // Apply position class based on direction and indicatorsPosition
      var direction = instance._settings.direction;
      var position = instance._settings.indicatorsPosition;
      
      if(direction === 'vertical')
      {
        // For vertical: left or right
        if(position === 'left')
        {
          indicatorsContainer.addClass('left');
        }
        // right is default for vertical
      }
      else
      {
        // For horizontal: top or bottom
        if(position === 'top')
        {
          indicatorsContainer.addClass('top');
        }
        // bottom is default for horizontal
      }

      for(var i = 0; i < slides.length; i++)
      {
        var indicator = $('<button>', {
          class: 'indicator',
          type: 'button',
          'aria-label': 'Go to slide ' + (i + 1)
        });
        if(i === instance._data.currentIndex)
        {
          indicator.addClass('active');
        }
        indicator.on('click.' + className, (function(index)
        {
          return function(e)
          {
            e.preventDefault();
            CarouselAPI.goTo(instance, index);
          };
        })(i));
        indicatorsContainer.append(indicator);
        indicators.push(indicator);
      }

      element.append(indicatorsContainer);
    },

    _update: function(instance)
    {
      var container = instance._data.container;
      var slides = instance._data.slides;
      var currentIndex = instance._data.currentIndex;
      var previousIndex = instance._data.previousIndex;
      var arrows = instance._data.arrows;
      var indicators = instance._data.indicators;

      if(slides.length === 0)
      {
        return;
      }

      // Update transform based on direction
      if(instance._settings.direction === 'vertical')
      {
        var translateY = -currentIndex * 100;
        container.css('transform', 'translateY(' + translateY + '%)');
      }
      else
      {
        var translateX = -currentIndex * 100;
        container.css('transform', 'translateX(' + translateX + '%)');
      }

      // Update arrows
      if(arrows.prev && arrows.next)
      {
        if(!instance._settings.loop)
        {
          arrows.prev.prop('disabled', currentIndex === 0);
          arrows.next.prop('disabled', currentIndex === slides.length - 1);
        }
        else
        {
          arrows.prev.prop('disabled', false);
          arrows.next.prop('disabled', false);
        }
      }

      // Update indicators
      indicators.forEach(function(indicator, index)
      {
        if(index === currentIndex)
        {
          indicator.addClass('active');
        }
        else
        {
          indicator.removeClass('active');
        }
      });

      // Trigger onChange callback if index changed
      if(currentIndex !== previousIndex && previousIndex !== -1)
      {
        Utils.callEvent(instance._element, 'change', instance._settings.onChange, instance, currentIndex, previousIndex);
      }
      
      // Update previous index
      instance._data.previousIndex = currentIndex;
    },

    next: function(instance)
    {
      var slides = instance._data.slides;
      var currentIndex = instance._data.currentIndex;

      if(slides.length === 0)
      {
        return instance;
      }

      if(instance._settings.loop)
      {
        currentIndex = (currentIndex + 1) % slides.length;
      }
      else
      {
        currentIndex = Math.min(currentIndex + 1, slides.length - 1);
      }

      instance._data.currentIndex = currentIndex;
      CarouselAPI._update(instance);

      // Restart auto-play if enabled
      if(instance._settings.autoPlay)
      {
        CarouselAPI._stopAutoPlay(instance);
        CarouselAPI._startAutoPlay(instance);
      }

      return instance;
    },

    prev: function(instance)
    {
      var slides = instance._data.slides;
      var currentIndex = instance._data.currentIndex;

      if(slides.length === 0)
      {
        return instance;
      }

      if(instance._settings.loop)
      {
        currentIndex = (currentIndex - 1 + slides.length) % slides.length;
      }
      else
      {
        currentIndex = Math.max(currentIndex - 1, 0);
      }

      instance._data.currentIndex = currentIndex;
      CarouselAPI._update(instance);

      // Restart auto-play if enabled
      if(instance._settings.autoPlay)
      {
        CarouselAPI._stopAutoPlay(instance);
        CarouselAPI._startAutoPlay(instance);
      }

      return instance;
    },

    goTo: function(instance, index)
    {
      var slides = instance._data.slides;

      if(slides.length === 0)
      {
        return instance;
      }

      index = Math.max(0, Math.min(index, slides.length - 1));
      instance._data.currentIndex = index;
      CarouselAPI._update(instance);

      // Restart auto-play if enabled
      if(instance._settings.autoPlay)
      {
        CarouselAPI._stopAutoPlay(instance);
        CarouselAPI._startAutoPlay(instance);
      }

      return instance;
    },

    _startAutoPlay: function(instance)
    {
      CarouselAPI._stopAutoPlay(instance);
      instance._data.autoPlayTimer = setInterval(function()
      {
        CarouselAPI.next(instance);
      }, instance._settings.autoPlayInterval);
    },

    _stopAutoPlay: function(instance)
    {
      if(instance._data.autoPlayTimer)
      {
        clearInterval(instance._data.autoPlayTimer);
        instance._data.autoPlayTimer = null;
      }
    },

    destroy: function(instance)
    {
      CarouselAPI._stopAutoPlay(instance);
      instance._element.removeData('carousel-api');
      return instance;
    }
  };

  /* ==========================================================================
      PROGRESS API
      ========================================================================== */

  var ProgressAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      Utils.requireType(element, 'div', 'Progress');
      Utils.requireClasses(element, ['ui', 'progress'], 'Progress');

      // Check if already initialized
      if(element.data('progress-api'))
      {
        var instance = element.data('progress-api');
        if(Utils.isObject(options))
          ProgressAPI._init(instance, options);
        return instance;
      }

      var instance = {
        _settings: {},
        _data: {
          observer: null
        },
        _element: element,
        _init: ProgressAPI._init,
        update: function()
        {
          return ProgressAPI._update(instance);
        },
        val: function(value)
        {
          if(arguments.length > 0)
          {
            element.attr('data-value', value);
          }
          else
          {
            return element.attr('data-value');
          }
        },
        elm: function()
        {
          return instance._element[0];
        },
        setIndeterminate: function(value)
        {
          return ProgressAPI.setIndeterminate(instance, value);
        },
        isIndeterminate: function()
        {
          return ProgressAPI.isIndeterminate(instance);
        },
        destroy: function()
        {
          return ProgressAPI.destroy(instance);
        }
      };

      element.data('progress-api', instance);
      ProgressAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options || {};
      var element = instance._element;

      instance._settings = $.extend({}, options);

      // Initial update
      ProgressAPI._update(instance);

      // Setup MutationObserver to watch for data-value changes
      if(instance._data.observer)
      {
        instance._data.observer.disconnect();
      }

      instance._data.observer = new MutationObserver(function(mutations)
      {
        mutations.forEach(function(mutation)
        {
          if(mutation.type === 'attributes' && mutation.attributeName === 'data-value')
          {
            ProgressAPI._update(instance);
          }
        });
      });

      instance._data.observer.observe(element[0], {
        attributes: true,
        attributeFilter: ['data-value']
      });

      return instance;
    },

    setIndeterminate: function(instance, value)
    {
      var element = instance._element;
      
      if(value === true)
      {
        element.addClass('indeterminate');
        // Ensure there's at least one fill bar
        if(element.find('.fill').length === 0)
        {
          element.append($('<div>', { class: 'fill' }));
        }
      }
      else
      {
        element.removeClass('indeterminate');
      }
      
      return instance;
    },

    isIndeterminate: function(instance)
    {
      return instance._element.hasClass('indeterminate');
    },

    _update: function(instance)
    {
      var element = instance._element;
      
      // Skip update if indeterminate
      if(ProgressAPI.isIndeterminate(instance))
      {
        return instance;
      }
      
      var percent = element.attr('data-value');

      if(percent === undefined || percent === null)
      {
        return instance;
      }

      var values = percent.split(',').map(function(p)
      {
        return parseFloat(p.trim()) || 0;
      }).filter(function(p)
      {
        return p >= 0; // Include 0 and positive values
      });

      var bars = element.find('.fill');

      for(var i = 0; i < values.length; i++)
      {   
        var percentValue = Math.max(0, Math.min(100, values[i])); // Clamp between 0 and 100
        var bar = null;
        if(i >= bars.length)
        {
          bar = $('<div>', {
            class: 'fill',
            style: 'width: ' + percentValue + '%'
          });
          element.append(bar);
        }
        else
        {
          bar = bars.eq(i);
        }
        bar.css('width', percentValue + '%');
        
        // Show percentage if there's a .percent element inside the bar
        var percentElement = bar.find('.percent');
        if(percentElement.length > 0)
        {
          percentElement.text(Math.round(percentValue) + '%');
        }
      }

      for(var i = values.length; i < bars.length; i++)
      {
        bars.eq(i).remove();
      }

      return instance;
    },

    destroy: function(instance)
    {
      if(instance._data.observer)
      {
        instance._data.observer.disconnect();
        instance._data.observer = null;
      }

      instance._element.removeData('progress-api');
      return instance;
    }
  };

  // jQuery plugin
  $.fn.progress = function(options)
  {
    var $original = this;
    var api = [];
    this.each(function()
    {
      var elm = $(this);
      var existingApi = elm.data('progress-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        api.push(existingApi);
      }
      else
      {
        api.push(ProgressAPI.setup(elm, options));
      }     
    });

    if(api.length === 0)
    {
      return null;
    }
    else if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }
    
    return {
      jquery: function() { return $original; },
      val: function(value)
      {
        if(arguments.length > 0)
        {
          for(var i = 0; i < api.length; i++)
          {
            api[i].val(value);
          }
        }
        else return api[0].val();
      },
      update: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].update();
        }
      },
      setIndeterminate: function(value)
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].setIndeterminate(value);
        }
        return this;
      },
      isIndeterminate: function()
      {
        if(api.length > 0)
        {
          return api[0].isIndeterminate();
        }
        return false;
      },
      destroy: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].destroy();
        }
      }
    }
  };

  // Tooltip API
  var TooltipAPI = {
    setup: function(element, options)
    {
      element = Utils.toElement(element);

      // Check if already initialized
      if(element.data('tooltip-api'))
      {
        return element.data('tooltip-api');
      }

      options = options || {};

      var instance = {
        _settings: {},
        _data: {
          tooltip: null,
          hoverTimer: null,
          visible: false,
          className: 'ui tooltip-' + Math.random().toString(36).substr(2, 9)
        },
        _element: element,
        _init: TooltipAPI._init,
        show: function()
        {
          return TooltipAPI.show(instance);
        },
        hide: function()
        {
          return TooltipAPI.hide(instance);
        },
        enable: function()
        {
          return TooltipAPI.enable(instance);
        },
        disable: function()
        {
          return TooltipAPI.disable(instance);
        },
        elm: function()
        {
          return instance._element[0];
        },
        destroy: function()
        {
          return TooltipAPI.destroy(instance);
        },
        update: function(newOptions)
        {
          return TooltipAPI._init(instance, $.extend({}, instance._settings, newOptions || {}));
        },
        text: function(text)
        {
          if(arguments.length > 0)  
          {
            return TooltipAPI.setText(instance, text);
          }
          else
          {
            return TooltipAPI.getText(instance);
          }
        }
      };

      element.data('tooltip-api', instance);
      TooltipAPI._init(instance, options);
      return instance;
    },

    _init: function(instance, options)
    {
      options = options || {};
      var element = instance._element;

      var offset = options.offset !== undefined ? options.offset : 
                   (instance._settings.offset !== undefined ? instance._settings.offset : defaults.tooltip.offset);
      
      // Ensure offset is an object with x and y
      if(!offset || typeof offset !== 'object')
      {
        offset = { x: 0, y: 0 };
      }
      if(offset.x === undefined) offset.x = 0;
      if(offset.y === undefined) offset.y = 0;

      instance._settings = {
        text: options.text !== undefined ? options.text : (element.attr('data-tooltip') || null),
        position: options.position !== undefined ? options.position : (element.attr('data-tooltip-position') || defaults.tooltip.position),
        hoverDelay: options.hoverDelay !== undefined ? options.hoverDelay : defaults.tooltip.hoverDelay,
        enabled: options.enabled !== undefined ? options.enabled : (element.attr('data-tooltip-disabled') === 'true' ? false : defaults.tooltip.enabled),
        html: options.html !== undefined ? options.html : defaults.tooltip.html,
        distance: options.distance !== undefined ? options.distance : (instance._settings.distance !== undefined ? instance._settings.distance : defaults.tooltip.distance),
        offset: offset,
        color: color = options.color !== undefined ? options.color : (element.attr('data-tooltip-color') || defaults.tooltip.color),
        onShow: options.onShow !== undefined ? options.onShow : (instance._settings.onShow !== undefined ? instance._settings.onShow : defaults.tooltip.onShow),
        onHide: options.onHide !== undefined ? options.onHide : (instance._settings.onHide !== undefined ? instance._settings.onHide : defaults.tooltip.onHide)
      };

      // Remove old event handlers
      element.off('mouseenter.tooltip mouseleave.tooltip mousemove.tooltip');

      if(instance._settings.enabled && instance._settings.text)
      {
        // Setup event handlers
        element.on('mouseenter.tooltip', function(e)
        {
          TooltipAPI._onMouseEnter(instance, e);
        });
        element.on('mouseleave.tooltip', function(e)
        {
          TooltipAPI._onMouseLeave(instance, e);
        });
        element.on('mousemove.tooltip', function(e)
        {
          TooltipAPI._onMouseMove(instance, e);
        });
      }
    },

    _onMouseEnter: function(instance, e)
    {
      if(!instance._settings.enabled || !instance._settings.text)
      {
        return;
      }

      // Clear any existing timer
      if(instance._data.hoverTimer)
      {
        clearTimeout(instance._data.hoverTimer);
        instance._data.hoverTimer = null;
      }

      // Set timer to show tooltip after delay
      instance._data.hoverTimer = setTimeout(function()
      {
        TooltipAPI.show(instance);
      }, instance._settings.hoverDelay);
    },

    _onMouseLeave: function(instance, e)
    {
      // Clear timer
      if(instance._data.hoverTimer)
      {
        clearTimeout(instance._data.hoverTimer);
        instance._data.hoverTimer = null;
      }

      TooltipAPI.hide(instance);
    },

    _onMouseMove: function(instance, e)
    {
      // Skip repositioning for range tooltips (they position themselves based on thumb position)
      if(instance._data.isRangeTooltip)
      {
        return;
      }
      
      // Update position based on element center, not mouse position
      if(instance._data.visible && instance._data.tooltip)
      {
        var elementOffset = instance._element.offset();
        var elementWidth = instance._element.outerWidth();
        var elementHeight = instance._element.outerHeight();
        TooltipAPI._positionTooltip(instance, elementOffset.left + elementWidth / 2, elementOffset.top + elementHeight / 2);
      }
    },

    show: function(instance)
    {
      if(!instance._settings.enabled || !instance._settings.text || instance._data.visible)
      {
        return instance;
      }

      var tooltipClass = 'ui tooltip';
      if(instance._settings.color)
        tooltipClass += ' ' + instance._settings.color;

      // Create tooltip if it doesn't exist
      if(!instance._data.tooltip)
      {
        instance._data.tooltip = $('<div>', {
          class: tooltipClass,
          'aria-hidden': 'true'
        });

        if(instance._settings.html)
        {
          instance._data.tooltip.html(instance._settings.text);
        }
        else
        {
          instance._data.tooltip.text(instance._settings.text);
        }

        $('body').append(instance._data.tooltip);
      }
      else
      {
        instance._data.tooltip[0].className = tooltipClass;
      }

      // Position tooltip based on element center (skip for range tooltips - they position themselves)
      if(!instance._data.isRangeTooltip)
      {
        var elementOffset = instance._element.offset();
        var elementWidth = instance._element.outerWidth();
        var elementHeight = instance._element.outerHeight();
        TooltipAPI._positionTooltip(instance, elementOffset.left + elementWidth / 2, elementOffset.top + elementHeight / 2);
      }

      // Show tooltip
      instance._data.tooltip.addClass('show');
      instance._data.visible = true;

      // Trigger onShow callback
      Utils.callEvent(instance._element, 'show-tooltip', instance._settings.onShow, instance);

      return instance;
    },

    hide: function(instance)
    {
      if(!instance._data.visible || !instance._data.tooltip)
      {
        return instance;
      }

      instance._data.tooltip.removeClass('show');
      instance._data.visible = false;

      // Trigger onHide callback
      Utils.callEvent(instance._element, 'hide-tooltip', instance._settings.onHide, instance);
      return instance;
    },

    _updatePosition: function(instance, e)
    {
      if(!instance._data.tooltip)
      {
        return;
      }

      var pageX = e.pageX;
      var pageY = e.pageY;
      TooltipAPI._positionTooltip(instance, pageX, pageY);
    },

    _positionTooltip: function(instance, x, y)
    {
      if(!instance._data.tooltip)
      {
        return;
      }

      var tooltip = instance._data.tooltip;
      var position = instance._settings.position;
      var tooltipWidth = tooltip.outerWidth();
      var tooltipHeight = tooltip.outerHeight();
      var elementWidth = instance._element.outerWidth();
      var elementHeight = instance._element.outerHeight();
      var windowWidth = $(window).width();
      var windowHeight = $(window).height();
      var scrollX = $(window).scrollLeft();
      var scrollY = $(window).scrollTop();
      var distance = instance._settings.distance || 8; // Distance from element
      var offsetX = instance._settings.offset.x || 0; // Additional X offset
      var offsetY = instance._settings.offset.y || 0; // Additional Y offset

      // Remove all position classes
      tooltip.removeClass('top bottom left right');

      // Calculate position
      var left = x;
      var top = y;

      switch(position)
      {
        case 'top':
          top = y - elementHeight/2 - tooltipHeight/2 - distance;
          tooltip.addClass('top');
          break;
        case 'bottom':
          top = y + elementHeight/2 + tooltipHeight/2 + distance;
          tooltip.addClass('bottom');
          break;
        case 'left':
          left = x - elementWidth/2 - tooltipWidth/2 - distance;
          tooltip.addClass('left');
          break;
        case 'right':
          left = x + elementWidth/2 + tooltipWidth/2 + distance;
          tooltip.addClass('right');
          break;
      }

      // Apply additional offset
      left += offsetX;
      top += offsetY;

      // Keep tooltip within viewport
      if(left < scrollX + 10)
      {
        left = scrollX + 10;
      }
      if(left + tooltipWidth > scrollX + windowWidth - 10)
      {
        left = scrollX + windowWidth - tooltipWidth - 10;
      }
      if(top < scrollY + 10)
      {
        top = scrollY + 10;
      }
      if(top + tooltipHeight > scrollY + windowHeight - 10)
      {
        top = scrollY + windowHeight - tooltipHeight - 10;
      }

      tooltip.css({
        left: left + 'px',
        top: top + 'px'
      });
    },

    enable: function(instance)
    {
      instance._settings.enabled = true;
      TooltipAPI._init(instance, instance._settings);
      return instance;
    },

    disable: function(instance)
    {
      instance._settings.enabled = false;
      TooltipAPI.hide(instance);
      instance._element.off('mouseenter.tooltip mouseleave.tooltip mousemove.tooltip');
      return instance;
    },

    destroy: function(instance)
    {
      TooltipAPI.hide(instance);
      
      if(instance._data.tooltip)
      {
        instance._data.tooltip.remove();
        instance._data.tooltip = null;
      }

      if(instance._data.hoverTimer)
      {
        clearTimeout(instance._data.hoverTimer);
        instance._data.hoverTimer = null;
      }

      instance._element.off('mouseenter.tooltip mouseleave.tooltip mousemove.tooltip');
      instance._element.removeData('tooltip-api');

      return instance;
    },

    setText: function(instance, text)
    {
      instance._settings.text = text;
      if(instance._data.tooltip)
      {
        if(instance._settings.html)
        {
          instance._data.tooltip.html(text);
        }
        else
        {
          instance._data.tooltip.text(text);
        }
      }
      return instance;
    },
    getHtml: function(instance)
    {
      return instance._settings.html;
    }
  };

  // jQuery plugin
  $.fn.tooltip = function(options)
  {
    var $original = this;
    if(typeof options === 'string')
    {
      // Method call
      var method = options;
      var args = Array.prototype.slice.call(arguments, 1);
      var results = [];

      this.each(function()
      {
        var elm = $(this);
        var api = elm.data('tooltip-api');
        if(api && typeof api[method] === 'function')
        {
          var result = api[method].apply(api, args);
          results.push(result);
        }
      });

      return results.length === 1 ? results[0] : this;
    }

    // Initialize
    var api = [];
    this.each(function()
    {
      var elm = $(this);
      api.push(TooltipAPI.setup(elm, options));
    });

    if(api.length === 0)
    {
      return null;
    }
    if(api.length === 1)
    {
      api[0].jquery = function() { return $original; };
      return api[0];
    }

    return {
      jquery: function() { return $original; },
      show: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].show();
        }
        return this;
      },
      hide: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].hide();
        }
        return this;
      },
      enable: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].enable();
        }
        return this;
      },
      disable: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].disable();
        }
        return this;
      },
      destroy: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].destroy();
        }
        return this;
      },
      update: function(newOptions)
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].update(newOptions);
        }
        return this;
      },
      text: function(text)
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].text(text);
        }
        return this;
      }
    };
  };

  // Auto-initialize tooltips with data attributes
  $(document).ready(function()
  {
    $('[data-tooltip]').each(function()
    {
      var elm = $(this);
      if(!elm.data('tooltip-api'))
      {
        TooltipAPI.setup(elm, {});
      }
    });
    
    // Global checkbox, radio, toggle click handlers (work everywhere, not just in forms)
    // Make the wrapper clickable to toggle the input (since inputs are display:none)
    $(document).on('click', '.ui.checkbox:not(.disabled), .ui.radio:not(.disabled), .ui.toggle:not(.disabled)', function(e) {
      // Don't interfere if clicking directly on the input or label (let native behavior handle it)
      if ($(e.target).is('input') || $(e.target).is('label') || $(e.target).closest('label').length) {
        return;
      }
      
      var $component = $(this);
      var $input = $component.find('input[type="checkbox"], input[type="radio"]').first();
      
      if ($input.length && !$input.prop('disabled')) {
        if ($input.attr('type') === 'radio') {
          // For radio, set checked and trigger change
          $input.prop('checked', true).trigger('change');
        } else {
          // For checkbox/toggle, toggle the checked state
          $input.prop('checked', !$input.prop('checked')).trigger('change');
        }
      }
    });
  });

  // jQuery plugin
  $.fn.carousel = function(options)
  {
    var api = [];
    this.each(function()
    {
      var elm = $(this);
      var existingApi = elm.data('carousel-api');
      if(existingApi)
      {
        // If API exists and options are passed, auto-refresh
        if(options !== undefined && options !== null)
        {
          existingApi.refresh(options);
        }
        api.push(existingApi);
      }
      else
      {
        api.push(CarouselAPI.setup(elm, options));
      }
    });

    if(api.length === 0)
    {
      return null;
    }
    if(api.length === 1)
    {
      return api[0];
    }

    return {
      next: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].next();
        }
        return this;
      },
      prev: function()
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].prev();
        }
        return this;
      },
      goTo: function(index)
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].goTo(index);
        }
        return this;
      },
      onChange: function(callback)
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].onChange(callback);
        }
        return this;
      },
      refresh: function(newOptions)
      {
        for(var i = 0; i < api.length; i++)
        {
          api[i].refresh(newOptions);
        }
        return this;
      }
    };
  };
});